import {
  renderRuleMarkupPlainText,
  type TalentActivation,
  type TalentRecord,
} from "@dm-display/shared";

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

export function hasActiveTalentFilters(f: TalentFilters): boolean {
  return (
    f.query.trim() !== "" ||
    f.tier !== null ||
    f.activation !== null ||
    f.ranked !== "all" ||
    f.origin !== "all"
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

function matchesQuery(talent: TalentRecord, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  const fields = [
    talent.fr?.name,
    talent.fr && renderRuleMarkupPlainText(talent.fr.description),
    talent.en?.name,
    talent.en && renderRuleMarkupPlainText(talent.en.description),
    talent.source,
  ];
  return fields.some((s) => s?.toLowerCase().includes(needle));
}

export function matchesTalentFilters(
  talent: TalentRecord,
  f: TalentFilters,
): boolean {
  return matchesFacets(talent, f) && matchesQuery(talent, f.query);
}
