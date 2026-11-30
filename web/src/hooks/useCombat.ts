import type { NpcRecord } from "@dm-display/shared";
import { useCallback, useEffect, useState } from "react";
import {
  addCombatants as addCombatantsState,
  loadCombatState,
  removeCombatant as removeCombatantState,
  saveCombatState,
  setCombatantColor,
  updateCombatantStrain,
  updateCombatantWounds,
  type Combatant,
  type CombatantColor,
} from "../utils/combatState";

export type CombatStore = {
  combatants: Combatant[];
  addCombatants: (npc: NpcRecord, count?: number) => void;
  setWounds: (id: string, wounds: number) => void;
  setStrain: (id: string, strain: number) => void;
  setColor: (id: string, color: CombatantColor | null) => void;
  removeCombatant: (id: string) => void;
  clearCombat: () => void;
};

export function useCombat(_npcs: NpcRecord[] = []): CombatStore {
  const [rawCombatants, setRawCombatants] = useState<Combatant[]>(() =>
    loadCombatState(),
  );

  useEffect(() => {
    saveCombatState(rawCombatants);
  }, [rawCombatants]);

  const addCombatants = useCallback((npc: NpcRecord, count = 1) => {
    setRawCombatants((prev) => addCombatantsState(prev, npc, count));
  }, []);

  const setWounds = useCallback((id: string, wounds: number) => {
    setRawCombatants((prev) => updateCombatantWounds(prev, id, wounds));
  }, []);

  const setStrain = useCallback((id: string, strain: number) => {
    setRawCombatants((prev) => updateCombatantStrain(prev, id, strain));
  }, []);

  const setColor = useCallback((id: string, color: CombatantColor | null) => {
    setRawCombatants((prev) => setCombatantColor(prev, id, color));
  }, []);

  const removeCombatant = useCallback((id: string) => {
    setRawCombatants((prev) => removeCombatantState(prev, id));
  }, []);

  const clearCombat = useCallback(() => {
    setRawCombatants([]);
  }, []);

  return {
    combatants: rawCombatants,
    addCombatants,
    setWounds,
    setStrain,
    setColor,
    removeCombatant,
    clearCombat,
  };
}
