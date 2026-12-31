import {
  adversaryTypeSchema,
  freeTextSchema,
  pickText,
  type NpcRecord,
} from "@dm-display/shared";
import { z } from "zod";
import type { Language } from "./language";

export const COMBAT_STORAGE_KEY = "dm-display:combat:v2";

export const COMBATANT_COLORS = [
  "orange",
  "purple",
  "green",
  "yellow",
  "pink",
  "white",
  "blue",
  "brown",
] as const;

export type CombatantColor = (typeof COMBATANT_COLORS)[number];

const text = z.string().regex(/\S/);
const critSchema = z.object({ id: text, total: z.number().int().min(1) });
const combatantSchema = z.object({
  id: text,
  npcId: text,
  name: freeTextSchema,
  type: adversaryTypeSchema,
  /** Per minion for a Minion group; pooled thresholds come from `members`. */
  woundThreshold: z.number().int().min(1),
  /** Minions in a Minion group; 1 for any other Combatant. */
  members: z.number().int().min(1).default(1),
  strainThreshold: z.number().int().min(1).optional(),
  token: z.number().int().min(1),
  wounds: z.number().int().min(0),
  strain: z.number().int().min(0),
  color: z.enum(COMBATANT_COLORS).nullable(),
  /** Ids of the states Rules; presence only, at most once each. */
  conditions: z.array(text).default([]),
  /** Unhealed Critical injuries; name and text are read from the rule data. */
  crits: z.array(critSchema).default([]),
});
const slotSchema = z.object({
  id: text,
  side: z.enum(["pc", "npc"]),
  combatantId: text.nullable(),
});
const combatStateSchema = z.object({
  nextToken: z.number().int().min(1),
  combatants: z.array(combatantSchema),
  selectedCombatantId: text.nullable().default(null),
  slots: z.array(slotSchema),
  currentSlot: z.number().int().min(0),
  round: z.number().int().min(1),
});

export type CombatState = z.infer<typeof combatStateSchema>;

export type InitiativeSlot = z.infer<typeof slotSchema>;
export type SlotSide = InitiativeSlot["side"];

export type Combatant = z.infer<typeof combatantSchema>;
export type CombatantCrit = z.infer<typeof critSchema>;

const npcSnapshot = (npc: NpcRecord) => ({
  name: npc.name,
  type: npc.type,
  woundThreshold: npc.woundThreshold,
  ...(npc.type === "nemesis" && npc.strainThreshold !== undefined
    ? { strainThreshold: npc.strainThreshold }
    : {}),
});

export const EMPTY_COMBAT: CombatState = {
  nextToken: 1,
  combatants: [],
  selectedCombatantId: null,
  slots: [],
  currentSlot: 0,
  round: 1,
};

export function combatantTitle(
  c: Pick<Combatant, "name" | "token">,
  language: Language,
): string {
  return `${pickText(c.name, language).text} (${c.token})`;
}

/** First palette colour with the fewest users: unused ones first, then cycling. */
export function nextCombatantColor(combatants: Combatant[]): CombatantColor {
  const uses = (color: CombatantColor) =>
    combatants.filter((c) => c.color === color).length;
  return COMBATANT_COLORS.reduce((best, color) =>
    uses(color) < uses(best) ? color : best,
  );
}

/** The wound threshold of the whole Combatant: pooled across a Minion group. */
export const pooledWoundThreshold = (
  c: Pick<Combatant, "woundThreshold" | "members">,
): number => c.woundThreshold * c.members;

/** Minions of a group still up: each full threshold of wounds takes one out. */
export function standingMembers(
  c: Pick<Combatant, "woundThreshold" | "members" | "wounds">,
): number {
  const down = Math.max(0, Math.ceil(c.wounds / c.woundThreshold) - 1);
  return Math.max(0, c.members - down);
}

export function addCombatants(
  state: CombatState,
  npc: NpcRecord,
  count: number,
): CombatState {
  if (!Number.isFinite(count) || count < 1) return state;
  const combatants = [...state.combatants];
  const requested = Math.floor(count);
  const isGroup = npc.type === "minion";
  const total = isGroup ? 1 : requested;
  for (let i = 0; i < total; i++) {
    combatants.push({
      id: crypto.randomUUID(),
      npcId: npc.id,
      ...npcSnapshot(npc),
      members: isGroup ? requested : 1,
      token: state.nextToken + i,
      wounds: 0,
      strain: 0,
      crits: [],
      color: nextCombatantColor(combatants),
      conditions: [],
    });
  }
  const added = combatants.slice(state.combatants.length);
  return {
    ...state,
    nextToken: state.nextToken + total,
    combatants,
    slots: [
      ...state.slots,
      ...added.map(() => ({
        id: crypto.randomUUID(),
        side: "npc" as const,
        combatantId: null,
      })),
    ],
  };
}

/** Counters run from 0 to this multiple of their threshold. */
const TRACKER_CEILING_FACTOR = 2;

export const trackerMax = (threshold: number): number =>
  threshold * TRACKER_CEILING_FACTOR;

function updateTracker(
  combatants: Combatant[],
  id: string,
  field: "wounds" | "strain",
  value: number,
): Combatant[] {
  if (!Number.isFinite(value)) return combatants;
  return combatants.map((c) => {
    if (c.id !== id) return c;
    const threshold =
      field === "wounds" ? pooledWoundThreshold(c) : c.strainThreshold;
    if (threshold === undefined) return c;
    const next = Math.min(
      trackerMax(threshold),
      Math.max(0, Math.trunc(value)),
    );
    return { ...c, [field]: next };
  });
}

export function updateCombatantWounds(
  combatants: Combatant[],
  id: string,
  wounds: number,
): Combatant[] {
  return updateTracker(combatants, id, "wounds", wounds);
}

/** A Critique on a Minion group: one minion's threshold + 1 wounds, so one member drops. */
export function dropMinion(combatants: Combatant[], id: string): Combatant[] {
  const group = combatants.find((c) => c.id === id);
  if (!group || group.type !== "minion") return combatants;
  const down = Math.max(0, Math.ceil(group.wounds / group.woundThreshold) - 1);
  return updateTracker(
    combatants,
    id,
    "wounds",
    (down + 1) * group.woundThreshold + 1,
  );
}

/** A nemesis over its wound threshold owes a Critique until one is added. Derived, never stored. */
export function isCritDue(
  c: Pick<
    Combatant,
    "type" | "wounds" | "woundThreshold" | "members" | "crits"
  >,
): boolean {
  return (
    c.type === "nemesis" &&
    c.wounds > pooledWoundThreshold(c) &&
    c.crits.length === 0
  );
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

export function addCondition(
  combatants: Combatant[],
  id: string,
  condition: string,
): Combatant[] {
  return combatants.map((c) =>
    c.id === id && !c.conditions.includes(condition)
      ? { ...c, conditions: [...c.conditions, condition] }
      : c,
  );
}

export function removeCondition(
  combatants: Combatant[],
  id: string,
  condition: string,
): Combatant[] {
  return combatants.map((c) =>
    c.id === id
      ? { ...c, conditions: c.conditions.filter((x) => x !== condition) }
      : c,
  );
}

/** A deleted state leaves every Combatant's Conditions. */
export function removeConditionEverywhere(
  combatants: Combatant[],
  condition: string,
): Combatant[] {
  return combatants.some((c) => c.conditions.includes(condition))
    ? combatants.map((c) =>
        c.conditions.includes(condition)
          ? { ...c, conditions: c.conditions.filter((x) => x !== condition) }
          : c,
      )
    : combatants;
}

export function addCombatantCrit(
  combatants: Combatant[],
  id: string,
  total: number,
): Combatant[] {
  const crit = { id: crypto.randomUUID(), total };
  return combatants.map((c) =>
    c.id === id ? { ...c, crits: [...c.crits, crit] } : c,
  );
}

/** Heals one Critical injury at once: no confirmation (#254). */
export function healCombatantCrit(
  combatants: Combatant[],
  id: string,
  critId: string,
): Combatant[] {
  return combatants.map((c) =>
    c.id === id ? { ...c, crits: c.crits.filter((x) => x.id !== critId) } : c,
  );
}

export function removeCombatant(list: Combatant[], id: string): Combatant[] {
  return list.filter((c) => c.id !== id);
}

/** Removes a Combatant, emptying the slots it filled; clears the selection if it was selected. */
export function removeFromState(state: CombatState, id: string): CombatState {
  return {
    ...state,
    combatants: removeCombatant(state.combatants, id),
    slots: state.slots.map((slot) =>
      slot.combatantId === id ? { ...slot, combatantId: null } : slot,
    ),
    selectedCombatantId:
      state.selectedCombatantId === id ? null : state.selectedCombatantId,
  };
}

/** A deleted NPC's Combatants leave the fight. */
export const removeNpcFromState = (
  state: CombatState,
  npcId: string,
): CombatState =>
  state.combatants
    .filter((c) => c.npcId === npcId)
    .reduce((next, c) => removeFromState(next, c.id), state);

/** A moved NPC's Combatants follow it, wounds and Conditions unchanged. */
export const moveNpcInState = (
  state: CombatState,
  from: string,
  to: string,
): CombatState => ({
  ...state,
  combatants: state.combatants.map((c) =>
    c.npcId === from ? { ...c, npcId: to } : c,
  ),
});

export function resolveCombatant(c: Combatant, liveNpc?: NpcRecord): Combatant {
  if (!liveNpc) return c;
  const next: Combatant = { ...c, ...npcSnapshot(liveNpc) };
  if (!("strainThreshold" in npcSnapshot(liveNpc))) delete next.strainThreshold;
  return next;
}

export function isCombatantIncapacitated(
  c: Pick<
    Combatant,
    | "type"
    | "wounds"
    | "strain"
    | "woundThreshold"
    | "members"
    | "strainThreshold"
  >,
): boolean {
  return (
    c.wounds > pooledWoundThreshold(c) ||
    (c.type === "nemesis" &&
      c.strainThreshold !== undefined &&
      c.strain > c.strainThreshold)
  );
}

function hasConsistentSlots(state: CombatState): boolean {
  if (state.slots.length === 0) return true;
  const ids = new Set(state.combatants.map((c) => c.id));
  return (
    state.currentSlot < state.slots.length &&
    state.slots.every((s) => s.combatantId === null || ids.has(s.combatantId))
  );
}

export function loadCombatState(
  storage?: Pick<Storage, "getItem">,
): CombatState {
  try {
    const raw = (storage ?? localStorage).getItem(COMBAT_STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    const state = combatStateSchema.safeParse(parsed).data;
    return state && hasConsistentSlots(state) ? state : EMPTY_COMBAT;
  } catch {
    return EMPTY_COMBAT;
  }
}

export function saveCombatState(
  state: CombatState,
  storage?: Pick<Storage, "setItem">,
): void {
  try {
    const target = storage ?? localStorage;
    target.setItem(COMBAT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or security errors
  }
}
