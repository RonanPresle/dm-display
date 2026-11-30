import { npcSchema, type NpcRecord } from "@dm-display/shared";
import { describe, expect, it } from "vitest";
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

describe("setCombatantColor", () => {
  it("sets a color or clears it to null on the matching combatant only", () => {
    const [a, b] = addCombatants([], goblin, 2);
    const list = [a!, b!];
    const colored = setCombatantColor(list, a!.id, "red");
    expect(colored.map((c) => c.color)).toEqual(["red", null]);
    const cleared = setCombatantColor(colored, a!.id, null);
    expect(cleared.map((c) => c.color)).toEqual([null, null]);
  });
});

describe("removeCombatant", () => {
  it("removes only the combatant with the matching id", () => {
    const [a, b] = addCombatants([], goblin, 2);
    const list = [a!, b!];
    expect(removeCombatant(list, a!.id).map((c) => c.id)).toEqual([b!.id]);
    expect(removeCombatant(list, "missing")).toHaveLength(2);
  });
});

describe("resolveCombatant", () => {
  it("overrides snapshot fields from liveNpc while preserving instance state", () => {
    const base = {
      ...addCombatants([], goblin, 1)[0]!,
      wounds: 3,
      strain: 2,
      color: "sky" as const,
    };
    const updated = makeNpc({
      id: "goblin",
      name: "Goblin Chief",
      type: "rival",
      woundThreshold: 10,
      strainThreshold: 8,
    });
    expect(resolveCombatant(base, updated)).toEqual({
      ...base,
      name: "Goblin Chief",
      type: "rival",
      woundThreshold: 10,
      strainThreshold: 8,
    });
    expect(resolveCombatant(base)).toBe(base);
  });

  it("clears strainThreshold when liveNpc omits it", () => {
    const base = addCombatants([], warlord, 1)[0]!;
    const resolved = resolveCombatant(base, goblin);
    expect(resolved).not.toHaveProperty("strainThreshold");
  });
});

describe("isCombatantIncapacitated", () => {
  it("returns true only when wounds exceed woundThreshold", () => {
    expect(isCombatantIncapacitated({ wounds: 5, strain: 0, woundThreshold: 5 })).toBe(false);
    expect(isCombatantIncapacitated({ wounds: 6, strain: 0, woundThreshold: 5 })).toBe(true);
  });

  it("checks strainThreshold only when defined", () => {
    expect(isCombatantIncapacitated({ wounds: 0, strain: 5, woundThreshold: 5 })).toBe(false);
    expect(isCombatantIncapacitated({ wounds: 0, strain: 4, woundThreshold: 5, strainThreshold: 4 })).toBe(false);
    expect(isCombatantIncapacitated({ wounds: 0, strain: 5, woundThreshold: 5, strainThreshold: 4 })).toBe(true);
  });
});

describe("loadCombatState", () => {
  it("loads valid combatants from storage and strips unknown fields", () => {
    const valid = [
      { ...addCombatants([], warlord, 1)[0]!, color: "amber" as const },
      addCombatants([], goblin, 1)[0]!,
    ];
    const stored = JSON.stringify([{ ...valid[0], extra: 1 }, valid[1]]);
    const getItem = (k: string) => (k === COMBAT_STORAGE_KEY ? stored : null);
    expect(loadCombatState({ getItem })).toEqual(valid);
  });

  it("returns [] on missing key, malformed JSON, non-array, or read error", () => {
    for (const raw of [null, "{bad", "{}", "42"]) {
      expect(loadCombatState({ getItem: () => raw })).toEqual([]);
    }
    const failing = {
      getItem: () => {
        throw new Error("denied");
      },
    };
    expect(loadCombatState(failing)).toEqual([]);
  });

  it("returns [] when any stored item fails validation", () => {
    const ok = addCombatants([], warlord, 1)[0]!;
    const badItems: unknown[] = [
      null,
      { ...ok, id: " " },
      { ...ok, npcId: "" },
      { ...ok, name: "" },
      { ...ok, type: "boss" },
      { ...ok, woundThreshold: 0 },
      { ...ok, strainThreshold: 1.5 },
      { ...ok, instanceNumber: 0 },
      { ...ok, wounds: -1 },
      { ...ok, strain: 0.5 },
      { ...ok, color: "chartreuse" },
    ];
    for (const bad of badItems) {
      const stored = JSON.stringify([ok, bad]);
      expect(loadCombatState({ getItem: () => stored })).toEqual([]);
    }
  });
});

describe("saveCombatState", () => {
  it("serializes combatants to COMBAT_STORAGE_KEY", () => {
    const list = addCombatants([], goblin, 1);
    const saved = new Map<string, string>();
    saveCombatState(list, { setItem: (k, v) => saved.set(k, v) });
    expect(saved.get(COMBAT_STORAGE_KEY)).toBe(JSON.stringify(list));
  });

  it("ignores storage write errors without throwing", () => {
    const failing = {
      setItem: () => {
        throw new Error("quota");
      },
    };
    expect(() => saveCombatState([], failing)).not.toThrow();
  });
});
