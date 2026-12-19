import type { NpcRecord } from "@dm-display/shared";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { COMBAT_STORAGE_KEY } from "../utils/combatState";
import { useCombat } from "./useCombat";

const npc = (id: string, name: string, extra: Partial<NpcRecord> = {}) =>
  ({ id, name, type: "rival", woundThreshold: 5, ...extra }) as NpcRecord;

const goblin = npc("goblin", "Goblin");
const warlord = npc("warlord", "Warlord", {
  type: "nemesis",
  woundThreshold: 12,
  strainThreshold: 10,
});
const raised = { ...warlord, name: "High Warlord", woundThreshold: 20 };

const mount = (npcs: NpcRecord[] = []) =>
  renderHook((props: { npcs: NpcRecord[] }) => useCombat(props.npcs), {
    initialProps: { npcs },
  });

describe("useCombat", () => {
  beforeEach(() => localStorage.clear());

  it("keeps the fight across a reload and starts empty on corrupted data", () => {
    const first = mount().result;
    act(() => {
      first.current.dispatch({ type: "add", npc: goblin, count: 2 });
      first.current.dispatch({ type: "addSlot", side: "pc" });
      first.current.dispatch({ type: "next" });
    });
    const [a, b] = first.current.view.combatants;
    act(() => {
      first.current.dispatch({ type: "wounds", id: a!.id, value: 3 });
      first.current.dispatch({ type: "select", id: b!.id });
    });
    const saved = first.current.view;
    const again = mount().result.current.view;
    expect(again.combatants).toEqual(saved.combatants);
    expect(again.combatants[0]?.wounds).toBe(3);
    expect([again.slots, again.currentSlot, again.selectedCombatantId]).toEqual(
      [saved.slots, 1, b!.id],
    );
    localStorage.setItem(COMBAT_STORAGE_KEY, "{not-json");
    expect(mount().result.current.view.combatants).toEqual([]);
  });

  it("shows live NPC edits and keeps the snapshot of a deleted NPC", () => {
    const { result: r, rerender } = mount([goblin, warlord]);
    act(() => {
      r.current.dispatch({ type: "add", npc: goblin, count: 1 });
      r.current.dispatch({ type: "add", npc: warlord, count: 1 });
    });
    rerender({ npcs: [raised] });
    expect(r.current.view.combatants).toMatchObject([
      { npcId: "goblin", name: "Goblin", woundThreshold: 5 },
      { npcId: "warlord", name: "High Warlord", woundThreshold: 20 },
    ]);
  });

  it("lets a Nemesis play after the GM raises its wound threshold mid-fight", () => {
    const { result: r, rerender } = mount([warlord]);
    act(() => r.current.dispatch({ type: "add", npc: warlord, count: 1 }));
    const id = r.current.view.combatants[0]!.id;
    act(() => r.current.dispatch({ type: "wounds", id, value: 15 }));
    expect(r.current.view.playableIds.has(id)).toBe(false);
    rerender({ npcs: [raised] });
    expect(r.current.view.playableIds.has(id)).toBe(true);
    act(() => r.current.dispatch({ type: "fill", combatantId: id }));
    expect(r.current.view.actedIds.has(id)).toBe(true);
  });

  it("keeps untouched Combatants and the playable set identical across a wound", () => {
    const { result: r } = mount([goblin]);
    act(() => r.current.dispatch({ type: "add", npc: goblin, count: 2 }));
    const before = r.current.view;
    const [a, b] = before.combatants;
    act(() => r.current.dispatch({ type: "wounds", id: a!.id, value: 1 }));
    const after = r.current.view;
    expect(after.combatants[1]).toBe(b);
    expect(after.combatants[0]).not.toBe(a);
    expect(after.playableIds).toBe(before.playableIds);
    expect(after.actedIds).toBe(before.actedIds);
  });
});
