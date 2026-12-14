import { npcSchema, type NpcRecord } from "@dm-display/shared";
import { describe, expect, it, vi } from "vitest";
import {
  COMBAT_STORAGE_KEY,
  EMPTY_COMBAT,
  COMBATANT_COLORS,
  addCombatantCrit,
  addCombatants,
  addCondition,
  combatantTitle,
  healCombatantCrit,
  dropMinion,
  isCombatantIncapacitated,
  isCritDue,
  pooledWoundThreshold,
  standingMembers,
  loadCombatState,
  removeCombatant,
  removeCondition,
  resolveCombatant,
  saveCombatState,
  setCombatantColor,
  updateCombatantStrain,
  updateCombatantWounds,
} from "./combatState";

function makeNpc(
  overrides: Partial<NpcRecord> & { id: string; name: string },
): NpcRecord {
  const { id, world = "fantasy", filename = `${id}.yaml`, ...npc } = overrides;
  const parsed = npcSchema.parse({
    type: "minion",
    characteristics: {
      brawn: 2,
      agility: 2,
      intellect: 2,
      cunning: 2,
      willpower: 2,
      presence: 2,
    },
    soak: 2,
    woundThreshold: 5,
    defense: { melee: 0, ranged: 0 },
    ...npc,
  });
  return { ...parsed, id, world, filename };
}

const goblin = makeNpc({
  id: "goblin",
  name: "Goblin",
  type: "rival",
  woundThreshold: 5,
});
const skeleton = makeNpc({
  id: "skeleton",
  name: "Skeleton",
  woundThreshold: 5,
});
const warlord = makeNpc({
  id: "warlord",
  name: "Warlord",
  type: "nemesis",
  woundThreshold: 16,
  strainThreshold: 12,
});

describe("addCombatants", () => {
  it("adds one empty NPC slot per card at the end, keeping the current slot", () => {
    const before = {
      ...EMPTY_COMBAT,
      slots: [{ id: "pc-1", side: "pc" as const, combatantId: null }],
      currentSlot: 0,
      round: 2,
    };
    const state = addCombatants(before, goblin, 2);
    expect(state.slots.map((s) => [s.side, s.combatantId])).toEqual([
      ["pc", null],
      ["npc", null],
      ["npc", null],
    ]);
    expect([state.currentSlot, state.round]).toEqual([0, 2]);
  });

  it("adds N individual combatants with unique ids, snapshot fields and Token numbers", () => {
    const state = addCombatants(EMPTY_COMBAT, warlord, 2);
    const list = state.combatants;
    expect(list).toHaveLength(2);
    expect(list[0]?.id).not.toBe(list[1]?.id);
    expect(list[0]).toMatchObject({
      npcId: "warlord",
      name: "Warlord",
      type: "nemesis",
      woundThreshold: 16,
      strainThreshold: 12,
      token: 1,
      wounds: 0,
      strain: 0,
    });
    expect(list[1]?.token).toBe(2);
    expect(state.nextToken).toBe(3);
    const minion = addCombatants(EMPTY_COMBAT, goblin, 1).combatants[0];
    expect(minion).not.toHaveProperty("strainThreshold");
  });

  it("stores a strain threshold for nemeses only, even when a rival has one", () => {
    const rival = makeNpc({
      id: "captain",
      name: "Captain",
      type: "rival",
      woundThreshold: 8,
      strainThreshold: 9,
    });
    const added = addCombatants(EMPTY_COMBAT, rival, 1).combatants[0];
    expect(added).not.toHaveProperty("strainThreshold");
    expect(
      resolveCombatant({ ...added!, strain: 0 }, rival),
    ).not.toHaveProperty("strainThreshold");
  });

  it("never reuses a Token number, across NPCs and after removals", () => {
    const first = addCombatants(EMPTY_COMBAT, goblin, 2);
    const afterRemoval = {
      ...first,
      combatants: removeCombatant(first.combatants, first.combatants[1]!.id),
    };
    const next = addCombatants(
      addCombatants(afterRemoval, warlord, 1),
      goblin,
      1,
    );
    expect(next.combatants.map((c) => `${c.npcId}#${c.token}`)).toEqual([
      "goblin#1",
      "warlord#3",
      "goblin#4",
    ]);
  });

  it("gives new combatants the first unused palette colour, then cycles", () => {
    const state = addCombatants(EMPTY_COMBAT, goblin, 10);
    expect(state.combatants.map((c) => c.color)).toEqual([
      ...COMBATANT_COLORS,
      "orange",
      "purple",
    ]);
    const two = addCombatants(EMPTY_COMBAT, goblin, 2);
    const duplicated = setCombatantColor(
      two.combatants,
      two.combatants[0]!.id,
      "purple",
    );
    expect(
      addCombatants({ ...two, combatants: duplicated }, goblin, 1).combatants[2]
        ?.color,
    ).toBe("orange");
  });

  it("floors fractional counts and ignores non-positive or non-finite counts", () => {
    const base = addCombatants(EMPTY_COMBAT, goblin, 1);
    expect(addCombatants(base, goblin, 2.9).combatants).toHaveLength(3);
    for (const bad of [0, -2, 0.5, Number.NaN, Infinity, -Infinity]) {
      expect(addCombatants(base, goblin, bad)).toBe(base);
    }
  });
});

describe("minion groups", () => {
  it("makes one group of N: one combatant, one Token, one slot", () => {
    const state = addCombatants(EMPTY_COMBAT, skeleton, 3);
    expect(state.combatants).toHaveLength(1);
    expect(state.combatants[0]).toMatchObject({
      type: "minion",
      members: 3,
      woundThreshold: 5,
      token: 1,
    });
    expect(state.nextToken).toBe(2);
    expect(state.slots).toHaveLength(1);
    const again = addCombatants(state, skeleton, 2);
    expect(again.combatants.map((c) => [c.token, c.members])).toEqual([
      [1, 3],
      [2, 2],
    ]);
    expect(again.slots).toHaveLength(2);
  });

  it("keeps rivals and nemeses as individual combatants of one", () => {
    const state = addCombatants(EMPTY_COMBAT, goblin, 2);
    expect(state.combatants.map((c) => c.members)).toEqual([1, 1]);
  });

  it("pools the wound threshold and derives the standing members", () => {
    const [group] = addCombatants(EMPTY_COMBAT, skeleton, 3).combatants;
    expect(pooledWoundThreshold(group!)).toBe(15);
    const standing = (wounds: number) => standingMembers({ ...group!, wounds });
    expect([0, 1, 5, 6, 10, 11, 15, 16, 30].map(standing)).toEqual([
      3, 3, 3, 2, 2, 1, 1, 0, 0,
    ]);
  });

  it("caps wounds at twice the pooled threshold and flags incapacitation above it", () => {
    const [group] = addCombatants(EMPTY_COMBAT, skeleton, 3).combatants;
    expect(updateCombatantWounds([group!], group!.id, 31)[0]?.wounds).toBe(30);
    expect(isCombatantIncapacitated({ ...group!, wounds: 15 })).toBe(false);
    expect(isCombatantIncapacitated({ ...group!, wounds: 16 })).toBe(true);
  });

  it("loads older data as a group of one", () => {
    const [group] = addCombatants(EMPTY_COMBAT, skeleton, 1).combatants;
    const { members: _members, ...old } = group!;
    const storage = {
      getItem: () => JSON.stringify({ ...EMPTY_COMBAT, combatants: [old] }),
    };
    expect(loadCombatState(storage).combatants[0]?.members).toBe(1);
  });
});

describe("combatantTitle", () => {
  it("shows the name with the Token number in brackets, in the chosen language", () => {
    const c = { name: { fr: "Garde", en: "Guard" }, token: 3 };
    expect(combatantTitle(c, "fr")).toBe("Garde (3)");
    expect(combatantTitle(c, "en")).toBe("Guard (3)");
  });
});

describe("updateCombatantWounds", () => {
  it("updates target wounds, clamps to non-negative int, and ignores non-finite", () => {
    const [a, b] = addCombatants(EMPTY_COMBAT, goblin, 2).combatants;
    const list = [a!, b!];
    const hit = updateCombatantWounds(list, a!.id, 4.8);
    expect(hit.map((c) => c.wounds)).toEqual([4, 0]);
    expect(updateCombatantWounds(hit, a!.id, -3)[0]?.wounds).toBe(0);
    expect(updateCombatantWounds(hit, a!.id, Number.NaN)).toBe(hit);
    expect(updateCombatantWounds(hit, a!.id, Infinity)).toBe(hit);
  });

  it("caps wounds at twice the wound threshold", () => {
    const [a] = addCombatants(EMPTY_COMBAT, goblin, 1).combatants;
    expect(updateCombatantWounds([a!], a!.id, 10)[0]?.wounds).toBe(10);
    expect(updateCombatantWounds([a!], a!.id, 11)[0]?.wounds).toBe(10);
  });
});

describe("dropMinion and isCritDue", () => {
  const grunt = makeNpc({
    id: "grunt",
    name: "Grunt",
    type: "minion",
    woundThreshold: 4,
  });

  it("adds one threshold + 1 wounds so exactly one member drops", () => {
    const [g] = addCombatants(EMPTY_COMBAT, grunt, 3).combatants;
    expect(g!.members).toBe(3);
    const hit = dropMinion([g!], g!.id)[0]!;
    expect(hit.wounds).toBe(5);
    expect(standingMembers(hit)).toBe(2);
    expect(standingMembers(dropMinion([hit], g!.id)[0]!)).toBe(1);
  });

  it("drops exactly one member from any wound level, even on a threshold multiple", () => {
    const [g] = addCombatants(EMPTY_COMBAT, grunt, 5).combatants;
    const t = g!.woundThreshold;
    for (const wounds of [0, t, t + 1, 2 * t]) {
      const before = { ...g!, wounds };
      const after = dropMinion([before], g!.id)[0]!;
      expect(standingMembers(after)).toBe(standingMembers(before) - 1);
    }
  });

  it("ignores a non-minion", () => {
    const [a] = addCombatants(EMPTY_COMBAT, warlord, 1).combatants;
    const list = [a!];
    expect(dropMinion(list, a!.id)).toBe(list);
  });

  it("is due for a nemesis over threshold with no crit, and clears", () => {
    const [a] = addCombatants(EMPTY_COMBAT, warlord, 1).combatants;
    const t = a!.woundThreshold;
    expect(isCritDue({ ...a!, wounds: t })).toBe(false);
    expect(isCritDue({ ...a!, wounds: t + 1 })).toBe(true);
    expect(
      isCritDue({ ...a!, wounds: t + 1, crits: [{ id: "x", total: 5 }] }),
    ).toBe(false);
  });

  it("is never due for a rival or a minion group", () => {
    const rival = makeNpc({ id: "r", name: "Rival", type: "rival" });
    const [r] = addCombatants(EMPTY_COMBAT, rival, 1).combatants;
    expect(isCritDue({ ...r!, wounds: 99 })).toBe(false);
    const [g] = addCombatants(EMPTY_COMBAT, goblin, 2).combatants;
    expect(isCritDue({ ...g!, wounds: 99 })).toBe(false);
  });
});

describe("updateCombatantStrain", () => {
  it("updates target strain, clamps to non-negative int, and ignores non-finite", () => {
    const [a, b] = addCombatants(EMPTY_COMBAT, warlord, 2).combatants;
    const list = [a!, b!];
    const hit = updateCombatantStrain(list, a!.id, 6.7);
    expect(hit.map((c) => c.strain)).toEqual([6, 0]);
    expect(updateCombatantStrain(hit, a!.id, -2)[0]?.strain).toBe(0);
    expect(updateCombatantStrain(hit, a!.id, Number.NaN)).toBe(hit);
    expect(updateCombatantStrain(hit, a!.id, -Infinity)).toBe(hit);
  });

  it("caps strain at twice the strain threshold and ignores combatants without one", () => {
    const [a] = addCombatants(EMPTY_COMBAT, warlord, 1).combatants;
    expect(updateCombatantStrain([a!], a!.id, 24)[0]?.strain).toBe(24);
    expect(updateCombatantStrain([a!], a!.id, 25)[0]?.strain).toBe(24);
    const [g] = addCombatants(EMPTY_COMBAT, goblin, 1).combatants;
    expect(updateCombatantStrain([g!], g!.id, 3)[0]?.strain).toBe(0);
  });
});

const throwStorageError = (): never => {
  throw new Error("storage error");
};

describe("combatant operations", () => {
  it("sets/clears color and removes only the matching combatant", () => {
    const list = addCombatants(EMPTY_COMBAT, goblin, 2).combatants;
    const colored = setCombatantColor(list, list[0]!.id, "blue");
    expect(colored.map((c) => c.color)).toEqual(["blue", "purple"]);
    expect(setCombatantColor(colored, list[0]!.id, null)[0]?.color).toBeNull();
    expect(removeCombatant(list, list[0]!.id)).toEqual([list[1]]);
    expect(removeCombatant(list, "missing")).toHaveLength(2);
  });

  it("resolves liveNpc overrides while keeping state and clearing absent strain", () => {
    const base = {
      ...addCombatants(EMPTY_COMBAT, goblin, 1).combatants[0]!,
      wounds: 3,
      strain: 2,
      color: "blue" as const,
    };
    const resolved = resolveCombatant(base, { ...warlord, id: "goblin" });
    expect(resolved).toEqual({
      ...base,
      name: "Warlord",
      type: "nemesis",
      woundThreshold: 16,
      strainThreshold: 12,
    });
    expect(resolveCombatant(base)).toBe(base);
    expect(
      resolveCombatant(
        addCombatants(EMPTY_COMBAT, warlord, 1).combatants[0]!,
        goblin,
      ),
    ).not.toHaveProperty("strainThreshold");
  });

  it("marks incapacitated only when wounds or defined strain exceed threshold", () => {
    const base = {
      type: "nemesis" as const,
      wounds: 0,
      strain: 0,
      woundThreshold: 5,
      members: 1,
    };
    expect(isCombatantIncapacitated({ ...base, wounds: 5 })).toBe(false);
    expect(isCombatantIncapacitated({ ...base, wounds: 6 })).toBe(true);
    expect(isCombatantIncapacitated({ ...base, strain: 5 })).toBe(false);
    expect(
      isCombatantIncapacitated({ ...base, strainThreshold: 4, strain: 4 }),
    ).toBe(false);
    expect(
      isCombatantIncapacitated({ ...base, strainThreshold: 4, strain: 5 }),
    ).toBe(true);
    expect(
      isCombatantIncapacitated({
        ...base,
        type: "rival",
        strainThreshold: 4,
        strain: 5,
      }),
    ).toBe(false);
  });
});

describe("conditions", () => {
  const two = addCombatants(EMPTY_COMBAT, warlord, 2).combatants;
  const [a, b] = [two[0]!, two[1]!];

  it("starts without conditions", () => {
    expect(a.conditions).toEqual([]);
  });

  it("adds a condition to one combatant only, at most once", () => {
    const once = addCondition(two, a.id, "staggered");
    const twice = addCondition(once, a.id, "staggered");
    expect(twice[0]?.conditions).toEqual(["staggered"]);
    expect(twice[1]?.conditions).toEqual([]);
    expect(addCondition(twice, a.id, "disoriented")[0]?.conditions).toEqual([
      "staggered",
      "disoriented",
    ]);
  });

  it("removes a condition from that combatant only", () => {
    const both = addCondition(addCondition(two, a.id, "x"), b.id, "x");
    const next = removeCondition(both, a.id, "x");
    expect(next[0]?.conditions).toEqual([]);
    expect(next[1]?.conditions).toEqual(["x"]);
  });

  it("survives a reload and defaults to none for older data", () => {
    const state = {
      ...EMPTY_COMBAT,
      nextToken: 3,
      combatants: addCondition(two, a.id, "staggered"),
    };
    const store = new Map<string, string>();
    saveCombatState(state, { setItem: (k, v) => void store.set(k, v) });
    const getItem = (k: string) => store.get(k) ?? null;
    expect(loadCombatState({ getItem })).toEqual(state);
    const legacy = {
      ...state,
      combatants: state.combatants.map(({ conditions: _c, ...rest }) => rest),
    };
    const loaded = loadCombatState({
      getItem: () => JSON.stringify(legacy),
    });
    expect(loaded.combatants[0]?.conditions).toEqual([]);
  });
});

describe("combat storage", () => {
  const stored = (state: unknown) => (k: string) =>
    k === COMBAT_STORAGE_KEY ? JSON.stringify(state) : null;

  it("stores combat under the v2 key", () => {
    expect(COMBAT_STORAGE_KEY).toBe("dm-display:combat:v2");
  });

  it("loads a valid state and strips unknown fields", () => {
    const state = addCombatants(EMPTY_COMBAT, warlord, 2);
    const withExtra = {
      ...state,
      combatants: state.combatants.map((c) => ({ ...c, extra: 1 })),
    };
    expect(loadCombatState({ getItem: stored(withExtra) })).toEqual(state);
  });

  it("starts empty when v2 is missing, even if v1 data exists", () => {
    const v1 = JSON.stringify(
      addCombatants(EMPTY_COMBAT, goblin, 1).combatants,
    );
    const getItem = (k: string) => (k === "dm-display:combat:v1" ? v1 : null);
    expect(loadCombatState({ getItem })).toEqual(EMPTY_COMBAT);
  });

  it("starts empty on malformed, wrongly shaped or unreadable data", () => {
    for (const raw of ["{bad", "[]", "42", '{"nextToken":1}']) {
      expect(loadCombatState({ getItem: () => raw })).toEqual(EMPTY_COMBAT);
    }
    expect(loadCombatState({ getItem: throwStorageError })).toEqual(
      EMPTY_COMBAT,
    );
  });

  it("starts empty when any stored combatant or nextToken fails validation", () => {
    const state = addCombatants(EMPTY_COMBAT, warlord, 1);
    const ok = state.combatants[0]!;
    const bad = {
      id: " ",
      npcId: "",
      name: "",
      type: "boss",
      woundThreshold: 0,
      strainThreshold: 1.5,
      token: 0,
      wounds: -1,
      strain: 0.5,
      color: "chartreuse",
    };
    const variants = [
      { ...state, nextToken: 0 },
      { ...state, combatants: [ok, null] },
      ...Object.entries(bad).map(([k, v]) => ({
        ...state,
        combatants: [ok, { ...ok, [k]: v }],
      })),
    ];
    for (const variant of variants) {
      expect(loadCombatState({ getItem: stored(variant) })).toEqual(
        EMPTY_COMBAT,
      );
    }
  });

  it("starts empty when the slots contradict the state", () => {
    const base = addCombatants(EMPTY_COMBAT, goblin, 1);
    const id = base.combatants[0]!.id;
    const slot = (combatantId: string | null) => ({
      id: "s1",
      side: "npc",
      combatantId,
    });
    const broken = [
      { ...base, slots: [slot(id)], currentSlot: 1 },
      { ...base, slots: [slot("ghost")], currentSlot: 0 },
    ];
    for (const variant of broken) {
      expect(loadCombatState({ getItem: stored(variant) })).toEqual(
        EMPTY_COMBAT,
      );
    }
    const ok = { ...base, slots: [slot(id), slot(null)], currentSlot: 1 };
    expect(loadCombatState({ getItem: stored(ok) })).toEqual(ok);
  });

  it("serializes the state and ignores storage or localStorage errors", () => {
    const state = addCombatants(EMPTY_COMBAT, goblin, 1);
    const saved = new Map<string, string>();
    saveCombatState(state, { setItem: (k, v) => saved.set(k, v) });
    expect(saved.get(COMBAT_STORAGE_KEY)).toBe(JSON.stringify(state));
    expect(() =>
      saveCombatState(EMPTY_COMBAT, { setItem: throwStorageError }),
    ).not.toThrow();
    const spy = vi
      .spyOn(window, "localStorage", "get")
      .mockImplementation(throwStorageError);
    try {
      expect(loadCombatState()).toEqual(EMPTY_COMBAT);
      expect(() => saveCombatState(EMPTY_COMBAT)).not.toThrow();
    } finally {
      spy.mockRestore();
    }
  });
});

describe("critical injuries", () => {
  const npc = makeNpc({
    id: "eldoria/boss",
    name: "Boss",
    type: "nemesis",
    woundThreshold: 10,
    strainThreshold: 10,
  });

  it("adds and heals crits on one Combatant, keeping the rest", () => {
    const { combatants } = addCombatants(EMPTY_COMBAT, npc, 2);
    const [a, b] = combatants;
    expect(a?.crits).toEqual([]);
    const added = addCombatantCrit(combatants, a!.id, 42);
    expect(added[0]?.crits).toEqual([{ id: expect.any(String), total: 42 }]);
    expect(added[1]?.crits).toEqual([]);
    const healed = healCombatantCrit(added, a!.id, added[0]!.crits[0]!.id);
    expect(healed[0]?.crits).toEqual([]);
    expect(healed[1]).toBe(b);
  });

  it("loads v2 data saved before crits existed with no crits", () => {
    const saved = addCombatants(EMPTY_COMBAT, npc, 1);
    const legacy = {
      ...saved,
      combatants: saved.combatants.map(({ crits: _crits, ...c }) => c),
    };
    const storage = {
      getItem: () => JSON.stringify(legacy),
    };
    expect(loadCombatState(storage).combatants[0]?.crits).toEqual([]);
  });
});
