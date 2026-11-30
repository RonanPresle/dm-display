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

const TYPES = new Set<string>(["minion", "rival", "nemesis"]);
const COLORS = new Set<string>(COMBATANT_COLORS);
const isText = (v: unknown): v is string =>
  typeof v === "string" && v.trim().length > 0;
const isIntMin = (v: unknown, min: number): v is number =>
  typeof v === "number" && Number.isSafeInteger(v) && v >= min;

function parseCombatant(raw: unknown): Combatant | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const { id, npcId, name, type, woundThreshold, strainThreshold } = r;
  const { instanceNumber, wounds, strain, color } = r;
  if (
    !isText(id) ||
    !isText(npcId) ||
    !isText(name) ||
    typeof type !== "string" ||
    !TYPES.has(type) ||
    !isIntMin(woundThreshold, 1) ||
    !isIntMin(instanceNumber, 1) ||
    !isIntMin(wounds, 0) ||
    !isIntMin(strain, 0) ||
    (strainThreshold !== undefined && !isIntMin(strainThreshold, 1)) ||
    (color !== null && (typeof color !== "string" || !COLORS.has(color)))
  ) {
    return null;
  }
  const c: Combatant = {
    id,
    npcId,
    name,
    type: type as AdversaryType,
    woundThreshold,
    instanceNumber,
    wounds,
    strain,
    color: color as CombatantColor | null,
  };
  if (strainThreshold !== undefined) c.strainThreshold = strainThreshold;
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
    const items = parsed.map(parseCombatant);
    return items.every((c): c is Combatant => c !== null) ? items : [];
  } catch {
    return [];
  }
}

export function saveCombatState(
  combatants: Combatant[],
  storage: Pick<Storage, "setItem"> = localStorage,
): void {
  try {
    storage.setItem(COMBAT_STORAGE_KEY, JSON.stringify(combatants));
  } catch {
    // Ignore storage quota or security errors
  }
}
