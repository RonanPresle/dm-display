import { DEFAULT_TALENT_FILTERS, type TalentFilters } from "./talentFilter";

/** The Filter bar after "Voir dans Talents": the name searched, nothing else. */
export const filtersForTalent = (name: string): TalentFilters => ({
  ...DEFAULT_TALENT_FILTERS,
  query: name,
});

/** `items` with the one of id `highlightedId` first, if it is there. */
export function highlightFirst<T extends { id: string }>(
  items: readonly T[],
  highlightedId: string | null,
): T[] {
  const hit = items.find((i) => i.id === highlightedId);
  return hit ? [hit, ...items.filter((i) => i !== hit)] : [...items];
}
