import { npcSchema, type NpcRecord } from "@dm-display/shared";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { COMBAT_STORAGE_KEY, addCombatants } from "../utils/combatState";
import { useCombat } from "./useCombat";

const makeNpc = (
  id: string,
  name: string,
  extra: Partial<NpcRecord> = {},
): NpcRecord => ({
  ...npcSchema.parse({
    name,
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
    ...extra,
  }),
  id,
  world: "fantasy",
  filename: `${id}.yaml`,
});

const goblin = makeNpc("goblin", "Goblin");
const warlord = makeNpc("warlord", "Warlord", {
  type: "nemesis",
  woundThreshold: 16,
  strainThreshold: 12,
});

describe("useCombat", () => {
  beforeEach(() => localStorage.clear());

  it("hydrates from localStorage and falls back to [] on corrupted JSON", () => {
    const stored = addCombatants([], warlord, 1);
    localStorage.setItem(COMBAT_STORAGE_KEY, JSON.stringify(stored));
    expect(renderHook(() => useCombat()).result.current.combatants).toEqual(
      stored,
    );

    localStorage.setItem(COMBAT_STORAGE_KEY, "{not-json");
    expect(renderHook(() => useCombat()).result.current.combatants).toEqual([]);
  });

  it("adds combatants with default count 1 or explicit count", () => {
    const { result } = renderHook(() => useCombat());
    act(() => result.current.addCombatants(goblin));
    act(() => result.current.addCombatants(warlord, 2));
    expect(
      result.current.combatants.map((c) => `${c.npcId}#${c.instanceNumber}`),
    ).toEqual(["goblin#1", "warlord#1", "warlord#2"]);
  });

  it("updates wounds for a combatant via setWounds", () => {
    const { result } = renderHook(() => useCombat());
    act(() => result.current.addCombatants(warlord, 2));
    const targetId = result.current.combatants[0]!.id;
    act(() => result.current.setWounds(targetId, 4));
    expect(result.current.combatants.map((c) => c.wounds)).toEqual([4, 0]);
  });

  it("updates strain for a combatant via setStrain", () => {
    const { result } = renderHook(() => useCombat());
    act(() => result.current.addCombatants(warlord, 2));
    const targetId = result.current.combatants[0]!.id;
    act(() => result.current.setStrain(targetId, 3));
    expect(result.current.combatants.map((c) => c.strain)).toEqual([3, 0]);
  });

  it("sets and clears combatant color via setColor", () => {
    const { result } = renderHook(() => useCombat());
    act(() => result.current.addCombatants(goblin));
    const id = result.current.combatants[0]!.id;
    act(() => result.current.setColor(id, "sky"));
    expect(result.current.combatants[0]?.color).toBe("sky");
    act(() => result.current.setColor(id, null));
    expect(result.current.combatants[0]?.color).toBeNull();
  });

  it("removes a single combatant via removeCombatant", () => {
    const { result } = renderHook(() => useCombat());
    act(() => result.current.addCombatants(goblin, 2));
    const [first, second] = result.current.combatants;
    act(() => result.current.removeCombatant(first!.id));
    expect(result.current.combatants).toEqual([second]);
  });

  it("clears all combatants via clearCombat", () => {
    const { result } = renderHook(() => useCombat());
    act(() => result.current.addCombatants(goblin, 2));
    act(() => result.current.clearCombat());
    expect(result.current.combatants).toEqual([]);
  });

  it("persists all mutations to localStorage and restores across remount", () => {
    const first = renderHook(() => useCombat());
    act(() => {
      first.result.current.addCombatants(goblin);
      first.result.current.addCombatants(warlord);
    });
    const [g, w] = first.result.current.combatants;
    act(() => {
      first.result.current.setWounds(w!.id, 5);
      first.result.current.setStrain(w!.id, 2);
      first.result.current.setColor(w!.id, "red");
      first.result.current.removeCombatant(g!.id);
    });
    const snapshot = first.result.current.combatants;
    first.unmount();

    const second = renderHook(() => useCombat());
    expect(second.result.current.combatants).toEqual(snapshot);
    act(() => second.result.current.clearCombat());
    second.unmount();

    expect(renderHook(() => useCombat()).result.current.combatants).toEqual([]);
  });

  it("resolves live NPC edits while keeping deleted NPC fallback snapshots", () => {
    const edited = {
      ...warlord,
      name: "High Warlord",
      woundThreshold: 20,
      strainThreshold: 15,
    };
    const { result, rerender } = renderHook(({ npcs }) => useCombat(npcs), {
      initialProps: { npcs: [goblin, warlord] },
    });
    act(() => {
      result.current.addCombatants(goblin);
      result.current.addCombatants(warlord);
    });
    rerender({ npcs: [edited] });
    expect(result.current.combatants).toMatchObject([
      { npcId: "goblin", name: "Goblin", woundThreshold: 5 },
      {
        npcId: "warlord",
        name: "High Warlord",
        woundThreshold: 20,
        strainThreshold: 15,
      },
    ]);
  });
});
