import { DEFAULT_TALENT_FILTERS, type TalentFilters } from "./talentFilter";

/** The Filter bar after "Voir dans Talents": the name searched, nothing else. */
export const filtersForTalent = (name: string): TalentFilters => ({
  ...DEFAULT_TALENT_FILTERS,
  query: name,
});
