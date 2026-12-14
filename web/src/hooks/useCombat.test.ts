import type { NpcRecord } from "@dm-display/shared";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import {
  COMBAT_STORAGE_KEY,
  EMPTY_COMBAT,
  addCombatants,
} from "../utils/combatState";
import { useCombat } from "./useCombat";

const npc = (id: string, name: string, extra: Partial<NpcRecord> = {}) =>
  ({ id, name, type: "rival", woundThreshold: 5, ...extra }) as NpcRecord;

const goblin = npc("goblin", "Goblin");
const warlord = npc("warlord", "Warlord", {
  type: "nemesis",
  woundThreshold: 16,
  strainThreshold: 12,
});
const mount = () => renderHook(() => useCombat());

describe("useCombat", () => {
  beforeEach(() => localStorage.clear());

  it("hydrates from localStorage and falls back to [] on corrupted JSON", () => {
    const stored = addCombatants(EMPTY_COMBAT, warlord, 1);
    localStorage.setItem(COMBAT_STORAGE_KEY, JSON.stringify(stored));
    expect(mount().result.current.combatants).toEqual(stored.combatants);
    localStorage.setItem(COMBAT_STORAGE_KEY, "{not-json");
    expect(mount().result.current.combatants).toEqual([]);
  });

  it("adds combatants with default count 1 or explicit count", () => {
    const { result: r } = mount();
    act(() => r.current.addCombatants(goblin));
    act(() => r.current.addCombatants(warlord, 2));
    expect(r.current.combatants.map((c) => `${c.npcId}#${c.token}`)).toEqual([
      "goblin#1",
      "warlord#2",
      "warlord#3",
    ]);
  });

  it("updates wounds for a combatant via setWounds", () => {
    const { result: r } = mount();
    act(() => r.current.addCombatants(warlord, 2));
    act(() => r.current.setWounds(r.current.combatants[0]!.id, 4));
    expect(r.current.combatants.map((c) => c.wounds)).toEqual([4, 0]);
  });

  it("updates strain for a combatant via setStrain", () => {
    const { result: r } = mount();
    act(() => r.current.addCombatants(warlord, 2));
    act(() => r.current.setStrain(r.current.combatants[0]!.id, 3));
    expect(r.current.combatants.map((c) => c.strain)).toEqual([3, 0]);
  });

  it("sets and clears combatant color via setColor", () => {
    const { result: r } = mount();
    act(() => r.current.addCombatants(goblin));
    const id = r.current.combatants[0]!.id;
    act(() => r.current.setColor(id, "blue"));
    expect(r.current.combatants[0]?.color).toBe("blue");
    act(() => r.current.setColor(id, null));
    expect(r.current.combatants[0]?.color).toBeNull();
  });

  it("removes a single combatant via removeCombatant", () => {
    const { result: r } = mount();
    act(() => r.current.addCombatants(goblin, 2));
    const [first, second] = r.current.combatants;
    act(() => r.current.removeCombatant(first!.id));
    expect(r.current.combatants).toEqual([second]);
  });

  it("clears all combatants via clearCombat", () => {
    const { result: r } = mount();
    act(() => r.current.addCombatants(goblin, 2));
    act(() => r.current.clearCombat());
    expect(r.current.combatants).toEqual([]);
    act(() => r.current.addCombatants(goblin));
    expect(r.current.combatants[0]?.token).toBe(1);
  });

  it("keeps slots, current slot and Round across a remount", () => {
    const { result: r1, unmount } = mount();
    act(() => r1.current.addCombatants(goblin, 2));
    act(() => r1.current.addSlot("pc"));
    act(() => r1.current.nextSlot());
    act(() => r1.current.nextSlot());
    const { slots, currentSlot, round } = r1.current;
    expect([slots.length, currentSlot, round]).toEqual([3, 2, 1]);
    unmount();
    const { result: r2 } = mount();
    expect(r2.current.slots).toEqual(slots);
    expect([r2.current.currentSlot, r2.current.round]).toEqual([2, 1]);
  });

  it("wraps into a new Round, resets the turn order and clears it all", () => {
    const { result: r } = mount();
    act(() => r.current.addCombatants(goblin));
    act(() => r.current.nextSlot());
    expect([r.current.round, r.current.currentSlot]).toEqual([2, 0]);
    act(() => r.current.resetTurnOrder());
    expect([r.current.round, r.current.slots.length]).toEqual([1, 1]);
    act(() => r.current.nextSlot());
    act(() => r.current.clearCombat());
    expect([r.current.round, r.current.slots.length]).toEqual([1, 0]);
  });

  it("persists all mutations to localStorage and restores across remount", () => {
    const { result: r1, unmount: u1 } = mount();
    act(() => {
      r1.current.addCombatants(goblin);
      r1.current.addCombatants(warlord);
    });
    const [g, w] = r1.current.combatants;
    act(() => {
      r1.current.setWounds(w!.id, 5);
      r1.current.setStrain(w!.id, 2);
      r1.current.setColor(w!.id, "brown");
      r1.current.removeCombatant(g!.id);
    });
    const snapshot = r1.current.combatants;
    u1();

    const { result: r2, unmount: u2 } = mount();
    expect(r2.current.combatants).toEqual(snapshot);
    act(() => r2.current.clearCombat());
    u2();
    expect(mount().result.current.combatants).toEqual([]);
  });

  it("resolves live NPC edits while keeping deleted NPC fallback snapshots", () => {
    const edited = {
      ...warlord,
      name: "High Warlord",
      woundThreshold: 20,
      strainThreshold: 15,
    };
    const { result: r, rerender } = renderHook(({ npcs }) => useCombat(npcs), {
      initialProps: { npcs: [goblin, warlord] },
    });
    act(() => {
      r.current.addCombatants(goblin);
      r.current.addCombatants(warlord);
    });
    rerender({ npcs: [edited] });
    expect(r.current.combatants).toMatchObject([
      { npcId: "goblin", name: "Goblin", woundThreshold: 5 },
      {
        npcId: "warlord",
        name: "High Warlord",
        woundThreshold: 20,
        strainThreshold: 15,
      },
    ]);
  });

  it("clamps trackers against the live thresholds the UI shows", () => {
    const edited = { ...warlord, woundThreshold: 20, strainThreshold: 15 };
    const { result: r } = renderHook(() => useCombat([edited]));
    act(() => r.current.addCombatants(warlord));
    const id = r.current.combatants[0]!.id;
    act(() => r.current.setWounds(id, 35));
    act(() => r.current.setStrain(id, 28));
    expect(r.current.combatants[0]).toMatchObject({ wounds: 35, strain: 28 });
    act(() => r.current.setWounds(id, 99));
    expect(r.current.combatants[0]?.wounds).toBe(40);
  });

  it("keeps the selected Combatant across a reload and clears it on removal", () => {
    const first = mount().result;
    act(() => first.current.addCombatants(goblin, 2));
    const [a, b] = first.current.combatants;
    act(() => first.current.selectCombatant(b!.id));
    expect(mount().result.current.selectedCombatantId).toBe(b!.id);
    act(() => first.current.removeCombatant(a!.id));
    expect(first.current.selectedCombatantId).toBe(b!.id);
    act(() => first.current.removeCombatant(b!.id));
    expect(first.current.selectedCombatantId).toBeNull();
    expect(mount().result.current.selectedCombatantId).toBeNull();
  });

  it("clears the selection when the fight is cleared", () => {
    const { result: r } = mount();
    act(() => r.current.addCombatants(goblin));
    act(() => r.current.selectCombatant(r.current.combatants[0]!.id));
    act(() => r.current.clearCombat());
    expect(r.current.selectedCombatantId).toBeNull();
  });
});
