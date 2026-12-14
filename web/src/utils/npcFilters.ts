import type { NpcRecord } from "@dm-display/shared";
import { matchesNpcQuery } from "./npcSearch";
import type { RuleLookup } from "./ruleLookup";

/** The PNJ Page's Filter bar state; kept in memory above the Pages. */
export type NpcFilters = { query: string };

export const DEFAULT_NPC_FILTERS: NpcFilters = { query: "" };

/** True as soon as the Filter bar differs from its default (drives `Effacer`). */
export const isNpcFiltered = (filters: NpcFilters): boolean =>
  filters.query !== DEFAULT_NPC_FILTERS.query;

export const filterNpcs = (
  npcs: NpcRecord[],
  filters: NpcFilters,
  ruleLookup: RuleLookup,
): NpcRecord[] =>
  npcs.filter((npc) => matchesNpcQuery(npc, filters.query, ruleLookup));
