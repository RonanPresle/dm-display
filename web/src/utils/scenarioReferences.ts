import { parseRuleMarkup, type NpcRecord } from "@dm-display/shared";
import type { Illustration } from "./illustrationScope";

const NPCS = "npcs";
const ILLUSTRATIONS = "illustrations";

/** The file name of an NPC without its extension: what `[[npcs:…]]` names. */
export const npcStem = (npc: Pick<NpcRecord, "filename">) =>
  npc.filename.replace(/\.json$/, "").toLowerCase();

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
  const cited = new Set<NpcRecord>();
  for (const seg of parseRuleMarkup(markdown)) {
    if (seg.kind !== "ref" || seg.type !== NPCS) continue;
    const npc = byStem.get(seg.id);
    if (npc) cited.add(npc);
  }
  return [...cited];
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
  const cited = new Set<Illustration>();
  for (const seg of parseRuleMarkup(markdown)) {
    if (seg.kind !== "ref" || seg.type !== ILLUSTRATIONS) continue;
    const illustration = byId.get(seg.id);
    if (illustration) cited.add(illustration);
  }
  return [...cited];
}

/** How long a reached entry stays highlighted. */
export const HIGHLIGHT_MS = 2000;

/** Whether the References column is shown, given what was stored and the width. */
export const referencesOpen = (
  stored: boolean | null,
  wide: boolean,
  narrowOpen: boolean,
) => (wide ? (stored ?? true) : narrowOpen);
