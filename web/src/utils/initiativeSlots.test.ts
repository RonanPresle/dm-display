import { describe, expect, it } from "vitest";
import { EMPTY_COMBAT, type CombatState } from "./combatState";
import {
  addSlot,
  nextSlot,
  removeSlot,
  resetTurnOrder,
  switchSlotSide,
} from "./initiativeSlots";

const slot = (id: string, side: "pc" | "npc", combatantId: string | null) => ({
  id,
  side,
  combatantId,
});
const withSlots = (
  slots: CombatState["slots"],
  currentSlot = 0,
  round = 1,
): CombatState => ({ ...EMPTY_COMBAT, slots, currentSlot, round });

describe("addSlot", () => {
  it("appends an empty slot of the requested side", () => {
    const state = addSlot(addSlot(EMPTY_COMBAT, "pc"), "npc");
    expect(state.slots.map((s) => [s.side, s.combatantId])).toEqual([
      ["pc", null],
      ["npc", null],
    ]);
    expect(state.slots[0]!.id).not.toBe(state.slots[1]!.id);
  });
});

describe("switchSlotSide", () => {
  it("flips the side and empties that slot only", () => {
    const state = withSlots([slot("a", "npc", "c1"), slot("b", "npc", "c2")]);
    expect(switchSlotSide(state, "a").slots).toEqual([
      slot("a", "pc", null),
      slot("b", "npc", "c2"),
    ]);
    expect(switchSlotSide(switchSlotSide(state, "a"), "a").slots[0]).toEqual(
      slot("a", "npc", null),
    );
  });
});

describe("removeSlot", () => {
  const three = [
    slot("a", "pc", null),
    slot("b", "npc", null),
    slot("c", "pc", null),
  ];

  it("keeps the same slot current when an earlier slot is removed", () => {
    expect(removeSlot(withSlots(three, 2), "a").currentSlot).toBe(1);
  });

  it("leaves the current index when a later slot is removed", () => {
    expect(removeSlot(withSlots(three, 1), "c").currentSlot).toBe(1);
  });

  it("clamps the current slot when the last, current slot goes", () => {
    expect(removeSlot(withSlots(three, 2), "c").currentSlot).toBe(1);
  });

  it("returns to 0 when the last slot is removed", () => {
    const state = removeSlot(withSlots([slot("a", "pc", null)]), "a");
    expect(state.slots).toEqual([]);
    expect(state.currentSlot).toBe(0);
  });

  it("ignores an unknown id", () => {
    const state = withSlots(three, 1);
    expect(removeSlot(state, "zzz")).toBe(state);
  });
});

describe("nextSlot", () => {
  it("does nothing without slots", () => {
    expect(nextSlot(EMPTY_COMBAT)).toBe(EMPTY_COMBAT);
  });

  it("moves to the next slot in the same Round", () => {
    const state = nextSlot(
      withSlots([slot("a", "pc", null), slot("b", "npc", null)]),
    );
    expect(state.currentSlot).toBe(1);
    expect(state.round).toBe(1);
  });

  it("starts a new Round and empties every slot when wrapping", () => {
    const state = nextSlot(
      withSlots([slot("a", "npc", "c1"), slot("b", "npc", "c2")], 1, 3),
    );
    expect(state.currentSlot).toBe(0);
    expect(state.round).toBe(4);
    expect(state.slots.map((s) => s.combatantId)).toEqual([null, null]);
  });

  it("wraps on a single slot", () => {
    expect(nextSlot(withSlots([slot("a", "pc", null)])).round).toBe(2);
  });
});

describe("resetTurnOrder", () => {
  it("keeps the slots but empties them, back to Round 1 on the first slot", () => {
    const state = resetTurnOrder({
      ...withSlots([slot("a", "npc", "c1"), slot("b", "pc", null)], 1, 5),
      nextToken: 4,
    });
    expect(state.slots).toEqual([
      slot("a", "npc", null),
      slot("b", "pc", null),
    ]);
    expect([state.currentSlot, state.round, state.nextToken]).toEqual([
      0, 1, 4,
    ]);
  });
});
