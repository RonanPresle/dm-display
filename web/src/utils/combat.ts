import type { NpcRecord } from "@dm-display/shared";
import * as combatants from "./combatState";
import {
  EMPTY_COMBAT,
  isCritDue,
  resolveCombatant,
  type Combatant,
  type CombatantColor,
  type CombatState,
  type InitiativeSlot,
  type SlotSide,
} from "./combatState";
import * as turns from "./initiativeSlots";

/** The loaded NPCs by id; a Combatant whose NPC is missing keeps its snapshot. */
export type NpcsById = ReadonlyMap<string, NpcRecord>;

type CombatantAction =
  | { type: "add"; npc: NpcRecord; count: number }
  | { type: "wounds"; id: string; value: number }
  | { type: "strain"; id: string; value: number }
  | { type: "color"; id: string; color: CombatantColor | null }
  | { type: "addCondition"; id: string; condition: string }
  | { type: "removeCondition"; id: string; condition: string }
  | { type: "removeConditionEverywhere"; condition: string }
  | { type: "addCrit"; id: string; total: number }
  | { type: "healCrit"; id: string; critId: string }
  | { type: "dropMinion"; id: string }
  | { type: "remove"; id: string }
  | { type: "clear" }
  | { type: "select"; id: string | null };

/** What follows an NPC file that was deleted or moved. */
type NpcFileAction =
  | { type: "removeNpc"; npcId: string }
  | { type: "moveNpc"; from: string; to: string };

type SlotAction =
  | { type: "addSlot"; side: SlotSide }
  | { type: "switchSlot"; id: string }
  | { type: "removeSlot"; id: string }
  | { type: "fill"; combatantId: string }
  | { type: "undo"; slotId: string }
  | { type: "next" }
  | { type: "reset" };

export type CombatAction = CombatantAction | NpcFileAction | SlotAction;

/** The one way the Combat page changes the fight. */
export type CombatDispatch = (action: CombatAction) => void;

/** What the Combat page shows: Combatants with live thresholds, and who can act. */
export type CombatView = {
  combatants: Combatant[];
  selectedCombatantId: string | null;
  slots: InitiativeSlot[];
  currentSlot: number;
  round: number;
  /** Combatants that can fill the current slot. */
  playableIds: ReadonlySet<string>;
  /** Combatants that already fill a slot this Round. */
  actedIds: ReadonlySet<string>;
  /** Nemeses that owe a Critical injury. */
  critDue: ReadonlySet<string>;
};

/**
 * A Combatant keeps its identity while neither it nor its NPC changed, so a
 * wound on one card leaves the others' props equal.
 */
const resolvedCache = new WeakMap<
  Combatant,
  { npc: NpcRecord | undefined; out: Combatant }
>();
function resolve(c: Combatant, npcs: NpcsById): Combatant {
  const npc = npcs.get(c.npcId);
  const hit = resolvedCache.get(c);
  if (hit && hit.npc === npc) return hit.out;
  const out = resolveCombatant(c, npc);
  resolvedCache.set(c, { npc, out });
  return out;
}

const onList = (
  state: CombatState,
  fn: (list: Combatant[]) => Combatant[],
): CombatState => {
  const next = fn(state.combatants);
  return next === state.combatants ? state : { ...state, combatants: next };
};

function slotTransition(state: CombatState, a: SlotAction): CombatState {
  switch (a.type) {
    case "addSlot":
      return turns.addSlot(state, a.side);
    case "switchSlot":
      return turns.switchSlotSide(state, a.id);
    case "removeSlot":
      return turns.removeSlot(state, a.id);
    case "fill":
      return turns.fillSlot(state, a.combatantId);
    case "undo":
      return turns.undoSlot(state, a.slotId);
    case "next":
      return turns.nextSlot(state);
    case "reset":
      return turns.resetTurnOrder(state);
  }
}

function npcFileOrSlotTransition(
  state: CombatState,
  a: NpcFileAction | SlotAction,
): CombatState {
  if (a.type === "removeNpc")
    return combatants.removeNpcFromState(state, a.npcId);
  if (a.type === "moveNpc")
    return combatants.moveNpcInState(state, a.from, a.to);
  return slotTransition(state, a);
}

function transition(s: CombatState, a: CombatAction): CombatState {
  switch (a.type) {
    case "add":
      return combatants.addCombatants(s, a.npc, a.count);
    case "wounds":
      return onList(s, (l) =>
        combatants.updateCombatantWounds(l, a.id, a.value),
      );
    case "strain":
      return onList(s, (l) =>
        combatants.updateCombatantStrain(l, a.id, a.value),
      );
    case "color":
      return onList(s, (l) => combatants.setCombatantColor(l, a.id, a.color));
    case "addCondition":
      return onList(s, (l) => combatants.addCondition(l, a.id, a.condition));
    case "removeCondition":
      return onList(s, (l) => combatants.removeCondition(l, a.id, a.condition));
    case "removeConditionEverywhere":
      return onList(s, (l) =>
        combatants.removeConditionEverywhere(l, a.condition),
      );
    case "addCrit":
      return onList(s, (l) => combatants.addCombatantCrit(l, a.id, a.total));
    case "healCrit":
      return onList(s, (l) => combatants.healCombatantCrit(l, a.id, a.critId));
    case "dropMinion":
      return onList(s, (l) => combatants.dropMinion(l, a.id));
    case "remove":
      return combatants.removeFromState(s, a.id);
    case "clear":
      return EMPTY_COMBAT;
    case "select":
      return { ...s, selectedCombatantId: a.id };
    default:
      return npcFileOrSlotTransition(s, a);
  }
}

/** Every transition sees the live thresholds; the stored state keeps only the snapshot. */
export function combatReducer(
  state: CombatState,
  action: CombatAction,
  npcs: NpcsById,
): CombatState {
  const stored = new Map<Combatant, Combatant>();
  const byId = new Map(state.combatants.map((c) => [c.id, c]));
  const live = state.combatants.map((c) => {
    const out = resolve(c, npcs);
    stored.set(out, c);
    return out;
  });
  const liveState = { ...state, combatants: live };
  const next = transition(liveState, action);
  if (next === liveState) return state;
  if (next.combatants === live)
    return { ...next, combatants: state.combatants };
  return {
    ...next,
    combatants: next.combatants.map(
      (c) => stored.get(c) ?? withSnapshotOf(c, byId.get(c.id)),
    ),
  };
}

/** A changed Combatant back to its stored snapshot; a new one already holds it. */
function withSnapshotOf(
  c: Combatant,
  before: Combatant | undefined,
): Combatant {
  if (!before) return c;
  const { strainThreshold: _live, ...rest } = c;
  const snapshot = {
    ...rest,
    name: before.name,
    type: before.type,
    woundThreshold: before.woundThreshold,
  };
  return before.strainThreshold === undefined
    ? snapshot
    : { ...snapshot, strainThreshold: before.strainThreshold };
}

const idsWhere = (
  list: Combatant[],
  test: (c: Combatant) => boolean,
): ReadonlySet<string> => new Set(list.filter(test).map((c) => c.id));

export function combatView(state: CombatState, npcs: NpcsById): CombatView {
  const resolved = state.combatants.map((c) => resolve(c, npcs));
  const live = { ...state, combatants: resolved };
  return {
    combatants: resolved,
    selectedCombatantId: state.selectedCombatantId,
    slots: state.slots,
    currentSlot: state.currentSlot,
    round: state.round,
    playableIds: idsWhere(resolved, (c) =>
      turns.canFillCurrentSlot(live, c.id),
    ),
    actedIds: idsWhere(resolved, (c) => turns.hasActed(state, c.id)),
    critDue: idsWhere(resolved, isCritDue),
  };
}
