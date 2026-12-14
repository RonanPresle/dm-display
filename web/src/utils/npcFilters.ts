import type { AdversaryType, NpcRecord } from "@dm-display/shared";
import { matchesNpcQuery } from "./npcSearch";
import type { RuleLookup } from "./ruleLookup";

/** The PNJ Page's Filter bar state; kept in memory above the Pages. */
export type NpcTypeFilter = AdversaryType | "all";
export type NpcFilters = { query: string; type: NpcTypeFilter };

export const DEFAULT_NPC_FILTERS: NpcFilters = { query: "", type: "all" };

/** True as soon as the Filter bar differs from its default; a blank search hides nothing (drives `Effacer`). */
export const isNpcFiltered = (filters: NpcFilters): boolean =>
  filters.query.trim() !== DEFAULT_NPC_FILTERS.query ||
  filters.type !== DEFAULT_NPC_FILTERS.type;

export const filterNpcs = (
  npcs: NpcRecord[],
  filters: NpcFilters,
  ruleLookup: RuleLookup,
): NpcRecord[] =>
  npcs.filter(
    (npc) =>
      (filters.type === "all" || npc.type === filters.type) &&
      matchesNpcQuery(npc, filters.query, ruleLookup),
  );
