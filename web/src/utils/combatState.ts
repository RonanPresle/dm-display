import {
  adversaryTypeSchema,
  freeTextSchema,
  type NpcRecord,
} from "@dm-display/shared";
import { z } from "zod";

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

const text = z.string().regex(/\S/);
const combatantSchema = z.object({
  id: text,
  npcId: text,
  name: freeTextSchema,
  type: adversaryTypeSchema,
  woundThreshold: z.number().int().min(1),
  strainThreshold: z.number().int().min(1).optional(),
  instanceNumber: z.number().int().min(1),
  wounds: z.number().int().min(0),
  strain: z.number().int().min(0),
  color: z.enum(COMBATANT_COLORS).nullable(),
});
const combatStateSchema = z.array(combatantSchema);

export type Combatant = z.infer<typeof combatantSchema>;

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

export function removeCombatant(list: Combatant[], id: string): Combatant[] {
  return list.filter((c) => c.id !== id);
}

export function resolveCombatant(c: Combatant, liveNpc?: NpcRecord): Combatant {
  if (!liveNpc) return c;
  const next: Combatant = { ...c, ...npcSnapshot(liveNpc) };
  if (liveNpc.strainThreshold === undefined) delete next.strainThreshold;
  return next;
}

export function isCombatantIncapacitated(
  c: Pick<
    Combatant,
    "wounds" | "strain" | "woundThreshold" | "strainThreshold"
  >,
): boolean {
  return (
    c.wounds > c.woundThreshold ||
    (c.strainThreshold !== undefined && c.strain > c.strainThreshold)
  );
}

export function loadCombatState(
  storage?: Pick<Storage, "getItem">,
): Combatant[] {
  try {
    const raw = (storage ?? localStorage).getItem(COMBAT_STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    return combatStateSchema.safeParse(parsed).data ?? [];
  } catch {
    return [];
  }
}

export function saveCombatState(
  combatants: Combatant[],
  storage?: Pick<Storage, "setItem">,
): void {
  try {
    const target = storage ?? localStorage;
    target.setItem(COMBAT_STORAGE_KEY, JSON.stringify(combatants));
  } catch {
    // Ignore storage quota or security errors
  }
}
