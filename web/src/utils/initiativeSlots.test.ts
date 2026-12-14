import { describe, expect, it } from "vitest";
import {
  EMPTY_COMBAT,
  removeFromState,
  type Combatant,
  type CombatState,
} from "./combatState";
import {
  addSlot,
  canFillCurrentSlot,
  fillSlot,
  hasActed,
  nextSlot,
  removeSlot,
  resetTurnOrder,
  switchSlotSide,
  undoSlot,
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

const fighter = (id: string, over: Partial<Combatant> = {}): Combatant => ({
  id,
  npcId: "n",
  token: 1,
  name: "Garde",
  type: "rival",
  wounds: 0,
  strain: 0,
  woundThreshold: 5,
  members: 1,
  color: null,
  conditions: [],
  crits: [],
  ...over,
});
const fight = (
  slots: CombatState["slots"],
  currentSlot = 0,
  combatants = [fighter("c1"), fighter("c2"), fighter("c3")],
): CombatState => ({ ...EMPTY_COMBAT, combatants, slots, currentSlot });

describe("fillSlot", () => {
  it("fills the current NPC slot and moves to the next one", () => {
    const state = fillSlot(
      fight([slot("a", "npc", null), slot("b", "npc", null)]),
      "c1",
    );
    expect(state.slots[0]!.combatantId).toBe("c1");
    expect(state.currentSlot).toBe(1);
    expect(hasActed(state, "c1")).toBe(true);
    expect(hasActed(state, "c2")).toBe(false);
  });

  it("stays on the last slot when it is filled", () => {
    const state = fillSlot(fight([slot("a", "npc", null)]), "c1");
    expect(state.slots[0]!.combatantId).toBe("c1");
    expect(state.currentSlot).toBe(0);
    expect(state.round).toBe(1);
  });

  it("ignores a Combatant that already acted, is incapacitated, or a PC slot", () => {
    const acted = fight([slot("a", "npc", "c1"), slot("b", "npc", null)], 1);
    expect(fillSlot(acted, "c1")).toBe(acted);
    const down = fight([slot("a", "npc", null)], 0, [
      fighter("c1", { wounds: 6 }),
    ]);
    expect(fillSlot(down, "c1")).toBe(down);
    expect(canFillCurrentSlot(down, "c1")).toBe(false);
    const pc = fight([slot("a", "pc", null)]);
    expect(fillSlot(pc, "c1")).toBe(pc);
  });
});

describe("undoSlot", () => {
  it("empties the slot and makes it current, so the Combatant has not acted", () => {
    const state = undoSlot(
      fight(
        [
          slot("a", "npc", "c1"),
          slot("b", "npc", "c2"),
          slot("c", "npc", null),
        ],
        2,
      ),
      "a",
    );
    expect(state.slots[0]!.combatantId).toBeNull();
    expect(state.slots[1]!.combatantId).toBe("c2");
    expect(state.currentSlot).toBe(0);
    expect(hasActed(state, "c1")).toBe(false);
  });
});

describe("removing", () => {
  it("empties the slots a removed Combatant filled, keeping the slots", () => {
    const state = removeFromState(
      fight([slot("a", "npc", "c1"), slot("b", "npc", "c2")], 2),
      "c1",
    );
    expect(state.slots).toEqual([
      slot("a", "npc", null),
      slot("b", "npc", "c2"),
    ]);
  });

  it("removing a filled slot makes its Combatant not acted", () => {
    const state = removeSlot(fight([slot("a", "npc", "c1")]), "a");
    expect(hasActed(state, "c1")).toBe(false);
  });
});
