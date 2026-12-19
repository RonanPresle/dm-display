import type { NpcRecord } from "@dm-display/shared";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  combatReducer,
  combatView,
  type CombatAction,
  type CombatView,
} from "../utils/combat";
import {
  loadCombatState,
  saveCombatState,
  type Combatant,
  type CombatantColor,
  type InitiativeSlot,
  type SlotSide,
} from "../utils/combatState";

/**
 * The callback props the combat components still take. Temporary: it goes
 * once they read `view` and call `dispatch` themselves (#471).
 */
type LegacyCombatStore = {
  combatants: Combatant[];
  selectedCombatantId: string | null;
  selectCombatant: (id: string | null) => void;
  slots: InitiativeSlot[];
  currentSlot: number;
  round: number;
  addSlot: (side: SlotSide) => void;
  switchSlotSide: (id: string) => void;
  removeSlot: (id: string) => void;
  nextSlot: () => void;
  /** Ids of the Combatants that can fill the current slot. */
  playableIds: string[];
  fillSlot: (combatantId: string) => void;
  undoSlot: (slotId: string) => void;
  resetTurnOrder: () => void;
  addCombatants: (npc: NpcRecord, count?: number) => void;
  setWounds: (id: string, wounds: number) => void;
  setStrain: (id: string, strain: number) => void;
  setColor: (id: string, color: CombatantColor | null) => void;
  addCondition: (id: string, condition: string) => void;
  removeCondition: (id: string, condition: string) => void;
  addCrit: (id: string, total: number) => void;
  dropMinion: (id: string) => void;
  healCrit: (id: string, critId: string) => void;
  removeCombatant: (id: string) => void;
  clearCombat: () => void;
};

export type CombatStore = LegacyCombatStore & {
  view: CombatView;
  dispatch: (action: CombatAction) => void;
};

type LegacyHandlers = Omit<
  LegacyCombatStore,
  | "combatants"
  | "selectedCombatantId"
  | "slots"
  | "currentSlot"
  | "round"
  | "playableIds"
>;

const legacyHandlers = (
  dispatch: (action: CombatAction) => void,
): LegacyHandlers => ({
  selectCombatant: (id) => dispatch({ type: "select", id }),
  addSlot: (side) => dispatch({ type: "addSlot", side }),
  switchSlotSide: (id) => dispatch({ type: "switchSlot", id }),
  removeSlot: (id) => dispatch({ type: "removeSlot", id }),
  nextSlot: () => dispatch({ type: "next" }),
  fillSlot: (combatantId) => dispatch({ type: "fill", combatantId }),
  undoSlot: (slotId) => dispatch({ type: "undo", slotId }),
  resetTurnOrder: () => dispatch({ type: "reset" }),
  addCombatants: (npc, count = 1) => dispatch({ type: "add", npc, count }),
  setWounds: (id, value) => dispatch({ type: "wounds", id, value }),
  setStrain: (id, value) => dispatch({ type: "strain", id, value }),
  setColor: (id, color) => dispatch({ type: "color", id, color }),
  addCondition: (id, condition) =>
    dispatch({ type: "addCondition", id, condition }),
  removeCondition: (id, condition) =>
    dispatch({ type: "removeCondition", id, condition }),
  addCrit: (id, total) => dispatch({ type: "addCrit", id, total }),
  dropMinion: (id) => dispatch({ type: "dropMinion", id }),
  healCrit: (id, critId) => dispatch({ type: "healCrit", id, critId }),
  removeCombatant: (id) => dispatch({ type: "remove", id }),
  clearCombat: () => dispatch({ type: "clear" }),
});

/** Joins ids into one comparable key; no id contains it. */
const ID_SEPARATOR = "\u0000";

/**
 * Keyed by the ids themselves: a wound does not change who can play, so the
 * set keeps its identity and memoized cards skip.
 */
function useStableIds(ids: ReadonlySet<string>): ReadonlySet<string> {
  const key = [...ids].join(ID_SEPARATOR);
  return useMemo(
    () => new Set(key === "" ? [] : key.split(ID_SEPARATOR)),
    [key],
  );
}

const EMPTY_NPCS: NpcRecord[] = [];

/** The fight, kept in localStorage: its view and the one way to change it. */
export function useCombat(npcs: NpcRecord[] = EMPTY_NPCS): CombatStore {
  const [state, setState] = useState(loadCombatState);

  useEffect(() => saveCombatState(state), [state]);

  const npcMap = useMemo(
    () => new Map(npcs.map((npc) => [npc.id, npc])),
    [npcs],
  );
  const dispatch = useCallback(
    (action: CombatAction) =>
      setState((prev) => combatReducer(prev, action, npcMap)),
    [npcMap],
  );

  const fresh = useMemo(() => combatView(state, npcMap), [state, npcMap]);
  const playableIds = useStableIds(fresh.playableIds);
  const actedIds = useStableIds(fresh.actedIds);
  const critDue = useStableIds(fresh.critDue);
  const view = useMemo(
    () => ({ ...fresh, playableIds, actedIds, critDue }),
    [fresh, playableIds, actedIds, critDue],
  );

  const handlers = useMemo(() => legacyHandlers(dispatch), [dispatch]);
  const playableList = useMemo(() => [...playableIds], [playableIds]);

  return {
    view,
    dispatch,
    ...handlers,
    combatants: view.combatants,
    selectedCombatantId: view.selectedCombatantId,
    slots: view.slots,
    currentSlot: view.currentSlot,
    round: view.round,
    playableIds: playableList,
  };
}
