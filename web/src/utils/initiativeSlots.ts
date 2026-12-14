import {
  isCombatantIncapacitated,
  type CombatState,
  type InitiativeSlot,
  type SlotSide,
} from "./combatState";

const emptied = (slots: InitiativeSlot[]): InitiativeSlot[] =>
  slots.map((slot) => ({ ...slot, combatantId: null }));

export function addSlot(state: CombatState, side: SlotSide): CombatState {
  const slot: InitiativeSlot = {
    id: crypto.randomUUID(),
    side,
    combatantId: null,
  };
  return { ...state, slots: [...state.slots, slot] };
}

/** Switching sides empties the slot: a Combatant only fills slots of its side. */
export function switchSlotSide(state: CombatState, id: string): CombatState {
  return {
    ...state,
    slots: state.slots.map((slot) =>
      slot.id === id
        ? {
            ...slot,
            side: slot.side === "pc" ? "npc" : "pc",
            combatantId: null,
          }
        : slot,
    ),
  };
}

/** Keeps the current slot on the same slot, or on the nearest one left. */
export function removeSlot(state: CombatState, id: string): CombatState {
  const index = state.slots.findIndex((slot) => slot.id === id);
  if (index < 0) return state;
  const slots = state.slots.filter((slot) => slot.id !== id);
  const shifted =
    index < state.currentSlot ? state.currentSlot - 1 : state.currentSlot;
  return {
    ...state,
    slots,
    currentSlot: Math.max(0, Math.min(shifted, slots.length - 1)),
  };
}

/** Skips the current slot; wrapping to the first one starts a new Round. */
export function nextSlot(state: CombatState): CombatState {
  if (state.slots.length === 0) return state;
  if (state.currentSlot + 1 < state.slots.length) {
    return { ...state, currentSlot: state.currentSlot + 1 };
  }
  return {
    ...state,
    slots: emptied(state.slots),
    currentSlot: 0,
    round: state.round + 1,
  };
}

export function resetTurnOrder(state: CombatState): CombatState {
  return { ...state, slots: emptied(state.slots), currentSlot: 0, round: 1 };
}

/** "Acted" is derived: a Combatant has acted when a slot holds it this Round. */
export function hasActed(state: CombatState, combatantId: string): boolean {
  return state.slots.some((slot) => slot.combatantId === combatantId);
}

/** The current slot is an empty NPC slot and the Combatant can play in it. */
export function canFillCurrentSlot(
  state: CombatState,
  combatantId: string,
): boolean {
  const slot = state.slots[state.currentSlot];
  const combatant = state.combatants.find((c) => c.id === combatantId);
  return (
    slot !== undefined &&
    combatant !== undefined &&
    slot.side === "npc" &&
    slot.combatantId === null &&
    !hasActed(state, combatantId) &&
    !isCombatantIncapacitated(combatant)
  );
}

/** Fills the current NPC slot with the Combatant, then moves to the next slot. */
export function fillSlot(state: CombatState, combatantId: string): CombatState {
  if (!canFillCurrentSlot(state, combatantId)) return state;
  const slots = state.slots.map((slot, i) =>
    i === state.currentSlot ? { ...slot, combatantId } : slot,
  );
  return {
    ...state,
    slots,
    currentSlot: Math.min(state.currentSlot + 1, slots.length - 1),
  };
}

/** Empties a filled slot and makes it current again. */
export function undoSlot(state: CombatState, slotId: string): CombatState {
  const index = state.slots.findIndex((slot) => slot.id === slotId);
  if (index < 0) return state;
  return {
    ...state,
    slots: state.slots.map((slot, i) =>
      i === index ? { ...slot, combatantId: null } : slot,
    ),
    currentSlot: index,
  };
}
