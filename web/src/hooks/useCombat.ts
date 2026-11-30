import type { NpcRecord } from "@dm-display/shared";
import { useState } from "react";
import {
  loadCombatState,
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
  const [rawCombatants] = useState<Combatant[]>(() => loadCombatState());

  return {
    combatants: rawCombatants,
    addCombatants: noop,
    setWounds: noop,
    setStrain: noop,
    setColor: noop,
    removeCombatant: noop,
    clearCombat: noop,
  };
}
