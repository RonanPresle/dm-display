import type { TalentActivation, TalentRecord } from "@dm-display/shared";
import { matchesSearch } from "./textSearch";

const RANKED_FILTERS = ["all", "ranked", "unranked"] as const;
const ORIGIN_FILTERS = ["all", "official", "custom"] as const;
export type RankedFilter = (typeof RANKED_FILTERS)[number];
export type OriginFilter = (typeof ORIGIN_FILTERS)[number];

export const parseRankedFilter = (v: string): RankedFilter =>
  RANKED_FILTERS.find((o) => o === v) ?? "all";
export const parseOriginFilter = (v: string): OriginFilter =>
  ORIGIN_FILTERS.find((o) => o === v) ?? "all";

export type TalentFilters = {
  query: string;
  tier: number | null;
  activation: TalentActivation | null;
  ranked: RankedFilter;
  origin: OriginFilter;
};

export const DEFAULT_TALENT_FILTERS: TalentFilters = {
  query: "",
  tier: null,
  activation: null,
  ranked: "all",
  origin: "all",
};

/** True as soon as the Filter bar differs from its default; a blank search hides nothing (drives `Effacer`). */
export function isTalentFiltered(f: TalentFilters): boolean {
  return (
    f.query.trim() !== DEFAULT_TALENT_FILTERS.query ||
    f.tier !== DEFAULT_TALENT_FILTERS.tier ||
    f.activation !== DEFAULT_TALENT_FILTERS.activation ||
    f.ranked !== DEFAULT_TALENT_FILTERS.ranked ||
    f.origin !== DEFAULT_TALENT_FILTERS.origin
  );
}

function matchesFacets(talent: TalentRecord, f: TalentFilters): boolean {
  if (f.tier !== null && talent.tier !== f.tier) return false;
  if (f.activation !== null && talent.activation !== f.activation) return false;
  if (f.ranked === "ranked" && !talent.ranked) return false;
  if (f.ranked === "unranked" && talent.ranked) return false;
  if (f.origin === "official" && talent.isCustom) return false;
  return !(f.origin === "custom" && !talent.isCustom);
}

export function matchesTalentFilters(
  talent: TalentRecord,
  f: TalentFilters,
): boolean {
  return (
    matchesFacets(talent, f) &&
    matchesSearch(f.query, [talent.name, talent.description])
  );
}
