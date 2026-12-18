import type { ApiIllustrationsResponse } from "@dm-display/shared";
import { ALL_WORLDS } from "./pages";

export type Illustration = ApiIllustrationsResponse["illustrations"][number];
export type IllustrationCategory = Illustration["category"];
export type CategoryFilter = IllustrationCategory | "all";

/** Common (`world: null`) sorts after every World. */
const commonLast = (a: Illustration, b: Illustration) =>
  Number(a.world === null) - Number(b.world === null);

const byWorld = (a: Illustration, b: Illustration) =>
  commonLast(a, b) || (a.world ?? "").localeCompare(b.world ?? "");

/**
 * The Illustrations a Page scope shows. A World shows its own, then Common's;
 * all Worlds show Worlds alphabetically, then Common. Catalog order is kept
 * within a scope (the sort is stable).
 */
export function scopeIllustrations(
  all: readonly Illustration[],
  world: string,
): Illustration[] {
  if (world === ALL_WORLDS) return all.toSorted(byWorld);
  const visible = all.filter((i) => i.world === null || i.world === world);
  return visible.toSorted(commonLast);
}

export const filterByCategory = (
  list: readonly Illustration[],
  category: CategoryFilter,
): Illustration[] =>
  category === "all" ? [...list] : list.filter((i) => i.category === category);
