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

function updateTracker(
  combatants: Combatant[],
  id: string,
  field: "wounds" | "strain",
  value: number,
): Combatant[] {
  if (!Number.isFinite(value)) return combatants;
  const next = Math.max(0, Math.trunc(value));
  return combatants.map((c) => (c.id === id ? { ...c, [field]: next } : c));
}

export function updateCombatantWounds(
  combatants: Combatant[],
  id: string,
  wounds: number,
): Combatant[] {
  return updateTracker(combatants, id, "wounds", wounds);
}

export function updateCombatantStrain(
  combatants: Combatant[],
  id: string,
  strain: number,
): Combatant[] {
  return updateTracker(combatants, id, "strain", strain);
}

export function setCombatantColor(
  combatants: Combatant[],
  id: string,
  color: CombatantColor | null,
): Combatant[] {
  return combatants.map((c) => (c.id === id ? { ...c, color } : c));
}

export function removeCombatant(
  combatants: Combatant[],
  id: string,
): Combatant[] {
  return combatants.filter((c) => c.id !== id);
}

export function resolveCombatant(
  combatant: Combatant,
  liveNpc?: NpcRecord,
): Combatant {
  if (!liveNpc) return combatant;
  const next: Combatant = { ...combatant, ...npcSnapshot(liveNpc) };
  if (liveNpc.strainThreshold === undefined) delete next.strainThreshold;
  return next;
}

export function isCombatantIncapacitated(
  c: Pick<Combatant, "wounds" | "strain" | "woundThreshold" | "strainThreshold">,
): boolean {
  return (
    c.wounds > c.woundThreshold ||
    (c.strainThreshold !== undefined && c.strain > c.strainThreshold)
  );
}

function parseCombatant(r: Record<string, unknown>): Combatant {
  const c: Combatant = {
    id: r.id as string,
    npcId: r.npcId as string,
    name: r.name as string,
    type: r.type as AdversaryType,
    woundThreshold: r.woundThreshold as number,
    instanceNumber: r.instanceNumber as number,
    wounds: r.wounds as number,
    strain: r.strain as number,
    color: r.color as CombatantColor | null,
  };
  if (r.strainThreshold !== undefined) {
    c.strainThreshold = r.strainThreshold as number;
  }
  return c;
}

export function loadCombatState(
  storage: Pick<Storage, "getItem"> = localStorage,
): Combatant[] {
  try {
    const raw = storage.getItem(COMBAT_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return (parsed as Record<string, unknown>[]).map(parseCombatant);
  } catch {
    return [];
  }
}
