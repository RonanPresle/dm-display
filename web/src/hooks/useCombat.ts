import type { NpcRecord } from "@dm-display/shared";
import { useCallback, useEffect, useMemo, useState } from "react";
import * as combat from "../utils/combatState";
import type { Combatant, CombatantColor } from "../utils/combatState";

export type CombatStore = {
  combatants: Combatant[];
  addCombatants: (npc: NpcRecord, count?: number) => void;
  setWounds: (id: string, wounds: number) => void;
  setStrain: (id: string, strain: number) => void;
  setColor: (id: string, color: CombatantColor | null) => void;
  removeCombatant: (id: string) => void;
  clearCombat: () => void;
};

const EMPTY_NPCS: NpcRecord[] = [];

export function useCombat(npcs: NpcRecord[] = EMPTY_NPCS): CombatStore {
  const [raw, setRaw] = useState<Combatant[]>(combat.loadCombatState);

  useEffect(() => combat.saveCombatState(raw), [raw]);

  const combatants = useMemo(() => {
    const npcMap = new Map(npcs.map((npc) => [npc.id, npc]));
    return raw.map((c) => combat.resolveCombatant(c, npcMap.get(c.npcId)));
  }, [raw, npcs]);

  const addCombatants = useCallback(
    (npc: NpcRecord, count = 1) =>
      setRaw((prev) => combat.addCombatants(prev, npc, count)),
    [],
  );
  const setWounds = useCallback(
    (id: string, wounds: number) =>
      setRaw((prev) => combat.updateCombatantWounds(prev, id, wounds)),
    [],
  );
  const setStrain = useCallback(
    (id: string, strain: number) =>
      setRaw((prev) => combat.updateCombatantStrain(prev, id, strain)),
    [],
  );
  const setColor = useCallback(
    (id: string, color: CombatantColor | null) =>
      setRaw((prev) => combat.setCombatantColor(prev, id, color)),
    [],
  );
  const removeCombatant = useCallback(
    (id: string) => setRaw((prev) => combat.removeCombatant(prev, id)),
    [],
  );
  const clearCombat = useCallback(() => setRaw([]), []);

  return {
    combatants,
    addCombatants,
    setWounds,
    setStrain,
    setColor,
    removeCombatant,
    clearCombat,
  };
}
