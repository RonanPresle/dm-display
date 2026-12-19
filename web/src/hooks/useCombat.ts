import type { NpcRecord } from "@dm-display/shared";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  combatReducer,
  combatView,
  type CombatAction,
  type CombatDispatch,
  type CombatView,
} from "../utils/combat";
import { loadCombatState, saveCombatState } from "../utils/combatState";

export type CombatStore = {
  view: CombatView;
  dispatch: CombatDispatch;
};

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

  return { view, dispatch };
}
