import type { NpcRecord } from "@dm-display/shared";
import { useCallback, useState } from "react";
import {
  addCombatants as addCombatantsState,
  loadCombatState,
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

const noop = () => {};

export function useCombat(_npcs: NpcRecord[] = []): CombatStore {
  const [rawCombatants, setRawCombatants] = useState<Combatant[]>(() =>
    loadCombatState(),
  );

  const addCombatants = useCallback((npc: NpcRecord, count = 1) => {
    setRawCombatants((prev) => addCombatantsState(prev, npc, count));
  }, []);

  const setWounds = useCallback((id: string, wounds: number) => {
    setRawCombatants((prev) => updateCombatantWounds(prev, id, wounds));
  }, []);

  const setStrain = useCallback((id: string, strain: number) => {
    setRawCombatants((prev) => updateCombatantStrain(prev, id, strain));
  }, []);

  return {
    combatants: rawCombatants,
    addCombatants,
    setWounds,
    setStrain,
    setColor: noop,
    removeCombatant: noop,
    clearCombat: noop,
  };
}
