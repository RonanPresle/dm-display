import type { NpcRecord } from "@dm-display/shared";
import { useCallback, useEffect, useMemo, useState } from "react";
import * as combat from "../utils/combatState";
import * as turns from "../utils/initiativeSlots";
import type {
  Combatant,
  CombatantColor,
  CombatState,
  InitiativeSlot,
  SlotSide,
} from "../utils/combatState";

export type CombatStore = {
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

const sameIds = (a: string[], b: string[]) =>
  a.length === b.length && a.every((id, i) => id === b[i]);

/**
 * A Combatant keeps its identity while neither it nor its NPC changed, so a
 * wound on one card leaves the others' props equal.
 */
const resolvedCache = new WeakMap<
  Combatant,
  { npc: NpcRecord | undefined; out: Combatant }
>();
function resolveCached(c: Combatant, npc: NpcRecord | undefined): Combatant {
  const hit = resolvedCache.get(c);
  if (hit && hit.npc === npc) return hit.out;
  const out = combat.resolveCombatant(c, npc);
  resolvedCache.set(c, { npc, out });
  return out;
}

const EMPTY_NPCS: NpcRecord[] = [];

export function useCombat(npcs: NpcRecord[] = EMPTY_NPCS): CombatStore {
  const [raw, setRaw] = useState<CombatState>(combat.loadCombatState);

  useEffect(() => combat.saveCombatState(raw), [raw]);

  const npcMap = useMemo(
    () => new Map(npcs.map((npc) => [npc.id, npc])),
    [npcs],
  );

  const combatants = useMemo(
    () => raw.combatants.map((c) => resolveCached(c, npcMap.get(c.npcId))),
    [raw, npcMap],
  );

  const mapCombatants = useCallback(
    (fn: (list: Combatant[]) => Combatant[]) =>
      setRaw((prev) => ({ ...prev, combatants: fn(prev.combatants) })),
    [],
  );
  const addCombatants = useCallback(
    (npc: NpcRecord, count = 1) =>
      setRaw((prev) => combat.addCombatants(prev, npc, count)),
    [],
  );
  const setWounds = useCallback(
    (id: string, wounds: number) =>
      mapCombatants((prev) =>
        combat.updateTrackerResolved(prev, npcMap, id, "wounds", (list) =>
          combat.updateCombatantWounds(list, id, wounds),
        ),
      ),
    [mapCombatants, npcMap],
  );
  const setStrain = useCallback(
    (id: string, strain: number) =>
      mapCombatants((prev) =>
        combat.updateTrackerResolved(prev, npcMap, id, "strain", (list) =>
          combat.updateCombatantStrain(list, id, strain),
        ),
      ),
    [mapCombatants, npcMap],
  );
  const setColor = useCallback(
    (id: string, color: CombatantColor | null) =>
      mapCombatants((prev) => combat.setCombatantColor(prev, id, color)),
    [mapCombatants],
  );
  const addCondition = useCallback(
    (id: string, condition: string) =>
      mapCombatants((prev) => combat.addCondition(prev, id, condition)),
    [mapCombatants],
  );
  const removeCondition = useCallback(
    (id: string, condition: string) =>
      mapCombatants((prev) => combat.removeCondition(prev, id, condition)),
    [mapCombatants],
  );
  const addCrit = useCallback(
    (id: string, total: number) =>
      mapCombatants((prev) => combat.addCombatantCrit(prev, id, total)),
    [mapCombatants],
  );
  const dropMinion = useCallback(
    (id: string) =>
      mapCombatants((prev) =>
        combat.updateTrackerResolved(prev, npcMap, id, "wounds", (list) =>
          combat.dropMinion(list, id),
        ),
      ),
    [mapCombatants, npcMap],
  );
  const healCrit = useCallback(
    (id: string, critId: string) =>
      mapCombatants((prev) => combat.healCombatantCrit(prev, id, critId)),
    [mapCombatants],
  );
  const removeCombatant = useCallback(
    (id: string) => setRaw((prev) => combat.removeFromState(prev, id)),
    [],
  );
  const selectCombatant = useCallback(
    (id: string | null) =>
      setRaw((prev) => ({ ...prev, selectedCombatantId: id })),
    [],
  );
  const clearCombat = useCallback(() => setRaw(combat.EMPTY_COMBAT), []);

  const addSlot = useCallback(
    (side: SlotSide) => setRaw((prev) => turns.addSlot(prev, side)),
    [],
  );
  const switchSlotSide = useCallback(
    (id: string) => setRaw((prev) => turns.switchSlotSide(prev, id)),
    [],
  );
  const removeSlot = useCallback(
    (id: string) => setRaw((prev) => turns.removeSlot(prev, id)),
    [],
  );
  const nextSlot = useCallback(() => setRaw(turns.nextSlot), []);
  const fillSlot = useCallback(
    (id: string) => setRaw((prev) => turns.fillSlot(prev, id)),
    [],
  );
  const undoSlot = useCallback(
    (id: string) => setRaw((prev) => turns.undoSlot(prev, id)),
    [],
  );
  const playable = useMemo(
    () =>
      combatants
        .filter((c) => turns.canFillCurrentSlot({ ...raw, combatants }, c.id))
        .map((c) => c.id),
    [raw, combatants],
  );
  // Same ids, same array: a wound does not change who can play.
  const [kept, setKept] = useState(playable);
  const playableIds = sameIds(kept, playable) ? kept : playable;
  if (playableIds !== kept) setKept(playable);
  const resetTurnOrder = useCallback(() => setRaw(turns.resetTurnOrder), []);

  return {
    combatants,
    selectedCombatantId: raw.selectedCombatantId,
    selectCombatant,
    slots: raw.slots,
    currentSlot: raw.currentSlot,
    round: raw.round,
    addSlot,
    switchSlotSide,
    removeSlot,
    nextSlot,
    playableIds,
    fillSlot,
    undoSlot,
    resetTurnOrder,
    addCombatants,
    setWounds,
    setStrain,
    setColor,
    addCondition,
    removeCondition,
    addCrit,
    dropMinion,
    healCrit,
    removeCombatant,
    clearCombat,
  };
}
