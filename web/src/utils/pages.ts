/** Page ids in tab order; the shortcut hint is the 1-based position. */
export const PAGES = [
  "scenario",
  "combat",
  "npcs",
  "talents",
  "images",
] as const;
export type Page = (typeof PAGES)[number];

export const PAGE_LABELS: Record<Page, string> = {
  scenario: "Scénario",
  combat: "Combat",
  npcs: "PNJ",
  talents: "Talents",
  images: "Images",
};

/** The World selection that shows every World at once. */
export const ALL_WORLDS = "";
