import type { AdversaryType, NpcRecord } from "@dm-display/shared";

export const COMBAT_STORAGE_KEY = "dm-display:combat:v1";

export const COMBATANT_COLORS = [
  "red",
  "orange",
  "amber",
  "emerald",
  "sky",
  "indigo",
  "purple",
  "pink",
] as const;

export type CombatantColor = (typeof COMBATANT_COLORS)[number];

export type Combatant = {
  id: string;
  npcId: string;
  name: string;
  type: AdversaryType;
  woundThreshold: number;
  strainThreshold?: number;
  instanceNumber: number;
  wounds: number;
  strain: number;
  color: CombatantColor | null;
};

const npcSnapshot = (npc: NpcRecord) => ({
  name: npc.name,
  type: npc.type,
  woundThreshold: npc.woundThreshold,
  ...(npc.strainThreshold !== undefined
    ? { strainThreshold: npc.strainThreshold }
    : {}),
});

export function addCombatants(
  combatants: Combatant[],
  npc: NpcRecord,
  count: number,
): Combatant[] {
  if (!Number.isFinite(count) || count < 1) return combatants;
  const maxInstance = combatants.reduce(
    (max, c) => (c.npcId === npc.id ? Math.max(max, c.instanceNumber) : max),
    0,
  );
  const added = Array.from({ length: Math.floor(count) }, (_, i) => ({
    id: crypto.randomUUID(),
    npcId: npc.id,
    ...npcSnapshot(npc),
    instanceNumber: maxInstance + i + 1,
    wounds: 0,
    strain: 0,
    color: null,
  }));
  return [...combatants, ...added];
}
