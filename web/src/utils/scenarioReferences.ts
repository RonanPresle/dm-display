import { parseRuleMarkup, type NpcRecord } from "@dm-display/shared";

const NPCS = "npcs";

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

/** How long a reached entry stays highlighted. */
export const HIGHLIGHT_MS = 2000;

/** Whether the References column is shown, given what was stored and the width. */
export const referencesOpen = (
  stored: boolean | null,
  wide: boolean,
  narrowOpen: boolean,
) => (wide ? (stored ?? true) : narrowOpen);
