import { parseRuleMarkup, type NpcRecord } from "@dm-display/shared";
import type { Illustration } from "./illustrationScope";

const NPCS = "npcs";
const ILLUSTRATIONS = "illustrations";

/** The file name of an NPC without its extension: what `[[npcs:…]]` names. */
export const npcStem = (npc: Pick<NpcRecord, "filename">) =>
  npc.filename.replace(/\.json$/, "").toLowerCase();

/** What `[[<type>:<id>]]` references resolve to in `byId`, in order of first mention. */
function citedBy<T>(
  markdown: string,
  type: string,
  byId: ReadonlyMap<string, T>,
): T[] {
  const cited = new Set<T>();
  for (const seg of parseRuleMarkup(markdown)) {
    if (seg.kind !== "ref" || seg.type !== type) continue;
    const found = byId.get(seg.id);
    if (found) cited.add(found);
  }
  return [...cited];
}

/**
 * The NPCs of `world` the Scenario cites, in order of first mention. A
 * reference naming no NPC of that World is left out.
 */
export function citedNpcs(
  markdown: string,
  world: string,
  npcs: readonly NpcRecord[],
): NpcRecord[] {
  const byStem = new Map(
    npcs.filter((n) => n.world === world).map((n) => [npcStem(n), n]),
  );
  return citedBy(markdown, NPCS, byStem);
}

/**
 * The Illustrations by id; an id present more than once is unresolved (the
 * catalog does not say which one is meant).
 */
export function resolvableIllustrations(
  all: readonly Illustration[],
): Map<string, Illustration> {
  const byId = new Map<string, Illustration>();
  const duplicated = new Set<string>();
  for (const illustration of all) {
    if (byId.has(illustration.id)) duplicated.add(illustration.id);
    byId.set(illustration.id, illustration);
  }
  for (const id of duplicated) byId.delete(id);
  return byId;
}

/**
 * The Illustrations the Scenario cites, in order of first mention, from any
 * World or Common. An id that resolves to none, or to several, is left out.
 */
export function citedIllustrations(
  markdown: string,
  all: readonly Illustration[],
): Illustration[] {
  const byId = resolvableIllustrations(all);
  return citedBy(markdown, ILLUSTRATIONS, byId);
}

/** How long a reached entry stays highlighted. */
export const HIGHLIGHT_MS = 2000;

/** Whether the References column is shown, given what was stored and the width. */
export const referencesOpen = (
  stored: boolean | null,
  wide: boolean,
  narrowOpen: boolean,
) => (wide ? (stored ?? true) : narrowOpen);
