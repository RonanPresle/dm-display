import { npcSchema, type NpcRecord } from "@dm-display/shared";
import { describe, expect, it, vi } from "vitest";
import {
  COMBAT_STORAGE_KEY,
  EMPTY_COMBAT,
  addCombatants,
  combatantTitle,
  isCombatantIncapacitated,
  pooledWoundThreshold,
  removeConditionEverywhere,
  removeNpcFromState,
  moveNpcInState,
  standingMembers,
  loadCombatState,
  saveCombatState,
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

describe("minion groups", () => {
  it("pools the wound threshold and derives the standing members", () => {
    const [group] = addCombatants(EMPTY_COMBAT, skeleton, 3).combatants;
    expect(pooledWoundThreshold(group!)).toBe(15);
    const standing = (wounds: number) => standingMembers({ ...group!, wounds });
    expect([0, 1, 5, 6, 10, 11, 15, 16, 30].map(standing)).toEqual([
      3, 3, 3, 2, 2, 1, 1, 0, 0,
    ]);
  });

  it("flags a Minion group incapacitated above its pooled threshold", () => {
    const [group] = addCombatants(EMPTY_COMBAT, skeleton, 3).combatants;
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

const throwStorageError = (): never => {
  throw new Error("storage error");
};

describe("combatant operations", () => {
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

  it("survives a reload and defaults to none for older data", () => {
    const state = {
      ...EMPTY_COMBAT,
      nextToken: 3,
      combatants: [{ ...two[0]!, conditions: ["staggered"] }, two[1]!],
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

describe("removeConditionEverywhere", () => {
  const fight = () =>
    addCombatants(addCombatants(EMPTY_COMBAT, warlord, 1), skeleton, 3)
      .combatants;
  const having = (...conditions: string[][]) =>
    fight().map((c, i) => ({ ...c, conditions: conditions[i] ?? [] }));
  const conditionsAfter = (list: ReturnType<typeof having>) =>
    removeConditionEverywhere(list, "dazed").map((c) => c.conditions);

  it("takes the state off a single Combatant and keeps the others", () => {
    expect(conditionsAfter(having(["dazed", "prone"], ["prone"]))).toEqual([
      ["prone"],
      ["prone"],
    ]);
  });

  it("takes it off a Minion group and every other holder at once", () => {
    const list = having(["dazed"], ["prone", "dazed"]);
    expect(list[1]?.members).toBe(3);
    expect(conditionsAfter(list)).toEqual([[], ["prone"]]);
  });

  it("changes nothing when no Combatant has it", () => {
    const list = having(["prone"]);
    expect(removeConditionEverywhere(list, "dazed")).toBe(list);
  });
});

describe("removeNpcFromState", () => {
  const fight = addCombatants(
    addCombatants(addCombatants(EMPTY_COMBAT, warlord, 2), skeleton, 3),
    goblin,
    1,
  );
  const [first, second, group, other] = fight.combatants;
  const slots = [first, second, group, other].map((c, i) => ({
    id: `slot-${i}`,
    side: "npc" as const,
    combatantId: c!.id,
  }));
  const state = { ...fight, slots, selectedCombatantId: second!.id };

  it("removes every Combatant of the NPC, freeing their slots", () => {
    const next = removeNpcFromState(state, warlord.id);

    expect(next.combatants).toEqual([group, other]);
    expect(next.slots.map((s) => s.combatantId)).toEqual([
      null,
      null,
      group!.id,
      other!.id,
    ]);
    expect(next.selectedCombatantId).toBeNull();
  });

  it("removes a Minion group whole, keeping the others' selection", () => {
    const next = removeNpcFromState(state, skeleton.id);

    expect(next.combatants).toEqual([first, second, other]);
    expect(next.slots.map((s) => s.combatantId)).toEqual([
      first!.id,
      second!.id,
      null,
      other!.id,
    ]);
    expect(next.selectedCombatantId).toBe(second!.id);
  });
});

describe("moveNpcInState", () => {
  const fight = addCombatants(
    addCombatants(EMPTY_COMBAT, warlord, 2),
    goblin,
    1,
  );
  const [first, second, other] = fight.combatants;
  const hurt = {
    ...fight,
    combatants: [
      { ...first!, wounds: 3, conditions: ["prone"] },
      second!,
      other!,
    ],
  };

  it("points the NPC's Combatants at its new id, keeping their state", () => {
    const next = moveNpcInState(hurt, warlord.id, "frost/warlord");

    expect(next.combatants).toEqual([
      { ...hurt.combatants[0], npcId: "frost/warlord" },
      { ...second, npcId: "frost/warlord" },
      other,
    ]);
    expect(next.slots).toBe(hurt.slots);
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
