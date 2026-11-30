import { npcSchema, type NpcRecord } from "@dm-display/shared";
import { describe, expect, it, vi } from "vitest";
import {
  COMBAT_STORAGE_KEY,
  addCombatants,
  isCombatantIncapacitated,
  loadCombatState,
  removeCombatant,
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

const goblin = makeNpc({ id: "goblin", name: "Goblin", woundThreshold: 5 });
const warlord = makeNpc({
  id: "warlord",
  name: "Warlord",
  type: "nemesis",
  woundThreshold: 16,
  strainThreshold: 12,
});

describe("addCombatants", () => {
  it("adds N individual combatants with unique ids, snapshot fields, and 1-based numbering", () => {
    const list = addCombatants([], warlord, 2);
    expect(list).toHaveLength(2);
    expect(list[0]?.id).not.toBe(list[1]?.id);
    expect(list[0]).toMatchObject({
      npcId: "warlord",
      name: "Warlord",
      type: "nemesis",
      woundThreshold: 16,
      strainThreshold: 12,
      instanceNumber: 1,
      wounds: 0,
      strain: 0,
      color: null,
    });
    expect(list[1]?.instanceNumber).toBe(2);
    const minion = addCombatants([], goblin, 1)[0];
    expect(minion).not.toHaveProperty("strainThreshold");
  });

  it("increments instanceNumber per npcId from the highest existing number", () => {
    const first = addCombatants([], goblin, 2);
    const afterGap = first.slice(1);
    const withMore = addCombatants(afterGap, goblin, 2);
    const withOther = addCombatants(withMore, warlord, 1);
    expect(withOther.map((c) => `${c.npcId}#${c.instanceNumber}`)).toEqual([
      "goblin#2",
      "goblin#3",
      "goblin#4",
      "warlord#1",
    ]);
  });

  it("floors fractional counts and ignores non-positive or non-finite counts", () => {
    const base = addCombatants([], goblin, 1);
    expect(addCombatants(base, goblin, 2.9)).toHaveLength(3);
    for (const bad of [0, -2, 0.5, Number.NaN, Infinity, -Infinity]) {
      expect(addCombatants(base, goblin, bad)).toBe(base);
    }
  });
});

describe("updateCombatantWounds", () => {
  it("updates target wounds, clamps to non-negative int, and ignores non-finite", () => {
    const [a, b] = addCombatants([], goblin, 2);
    const list = [a!, b!];
    const hit = updateCombatantWounds(list, a!.id, 4.8);
    expect(hit.map((c) => c.wounds)).toEqual([4, 0]);
    expect(updateCombatantWounds(hit, a!.id, -3)[0]?.wounds).toBe(0);
    expect(updateCombatantWounds(hit, a!.id, Number.NaN)).toBe(hit);
    expect(updateCombatantWounds(hit, a!.id, Infinity)).toBe(hit);
  });
});

describe("updateCombatantStrain", () => {
  it("updates target strain, clamps to non-negative int, and ignores non-finite", () => {
    const [a, b] = addCombatants([], warlord, 2);
    const list = [a!, b!];
    const hit = updateCombatantStrain(list, a!.id, 6.7);
    expect(hit.map((c) => c.strain)).toEqual([6, 0]);
    expect(updateCombatantStrain(hit, a!.id, -2)[0]?.strain).toBe(0);
    expect(updateCombatantStrain(hit, a!.id, Number.NaN)).toBe(hit);
    expect(updateCombatantStrain(hit, a!.id, -Infinity)).toBe(hit);
  });
});

const throwStorageError = (): never => {
  throw new Error("storage error");
};

describe("combatant operations", () => {
  it("sets/clears color and removes only the matching combatant", () => {
    const list = addCombatants([], goblin, 2);
    const colored = setCombatantColor(list, list[0]!.id, "red");
    expect(colored.map((c) => c.color)).toEqual(["red", null]);
    expect(setCombatantColor(colored, list[0]!.id, null)[0]?.color).toBeNull();
    expect(removeCombatant(list, list[0]!.id)).toEqual([list[1]]);
    expect(removeCombatant(list, "missing")).toHaveLength(2);
  });

  it("resolves liveNpc overrides while keeping state and clearing absent strain", () => {
    const base = {
      ...addCombatants([], goblin, 1)[0]!,
      wounds: 3,
      strain: 2,
      color: "sky" as const,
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
      resolveCombatant(addCombatants([], warlord, 1)[0]!, goblin),
    ).not.toHaveProperty("strainThreshold");
  });

  it("marks incapacitated only when wounds or defined strain exceed threshold", () => {
    const base = { wounds: 0, strain: 0, woundThreshold: 5 };
    expect(isCombatantIncapacitated({ ...base, wounds: 5 })).toBe(false);
    expect(isCombatantIncapacitated({ ...base, wounds: 6 })).toBe(true);
    expect(isCombatantIncapacitated({ ...base, strain: 5 })).toBe(false);
    expect(
      isCombatantIncapacitated({ ...base, strainThreshold: 4, strain: 4 }),
    ).toBe(false);
    expect(
      isCombatantIncapacitated({ ...base, strainThreshold: 4, strain: 5 }),
    ).toBe(true);
  });
});

describe("combat storage", () => {
  it("loads valid combatants from storage and strips unknown fields", () => {
    const a = { ...addCombatants([], warlord, 1)[0]!, color: "amber" as const };
    const b = addCombatants([], goblin, 1)[0]!;
    const stored = JSON.stringify([{ ...a, extra: 1 }, b]);
    const getItem = (k: string) => (k === COMBAT_STORAGE_KEY ? stored : null);
    expect(loadCombatState({ getItem })).toEqual([a, b]);
  });

  it("returns [] on missing, malformed, non-array, or read error", () => {
    for (const raw of [null, "{bad", "{}", "42"]) {
      expect(loadCombatState({ getItem: () => raw })).toEqual([]);
    }
    expect(loadCombatState({ getItem: throwStorageError })).toEqual([]);
  });

  it("returns [] when any stored item fails validation", () => {
    const ok = addCombatants([], warlord, 1)[0]!;
    const bad = {
      id: " ",
      npcId: "",
      name: "",
      type: "boss",
      woundThreshold: 0,
      strainThreshold: 1.5,
      instanceNumber: 0,
      wounds: -1,
      strain: 0.5,
      color: "chartreuse",
    };
    const items = [
      null,
      ...Object.entries(bad).map(([k, v]) => ({ ...ok, [k]: v })),
    ];
    for (const item of items) {
      expect(
        loadCombatState({ getItem: () => JSON.stringify([ok, item]) }),
      ).toEqual([]);
    }
  });
  it("serializes combatants and ignores storage or localStorage errors", () => {
    const list = addCombatants([], goblin, 1);
    const saved = new Map<string, string>();
    saveCombatState(list, { setItem: (k, v) => saved.set(k, v) });
    expect(saved.get(COMBAT_STORAGE_KEY)).toBe(JSON.stringify(list));
    expect(() =>
      saveCombatState([], { setItem: throwStorageError }),
    ).not.toThrow();
    const spy = vi
      .spyOn(window, "localStorage", "get")
      .mockImplementation(throwStorageError);
    try {
      expect(loadCombatState()).toEqual([]);
      expect(() => saveCombatState([])).not.toThrow();
    } finally {
      spy.mockRestore();
    }
  });
});
