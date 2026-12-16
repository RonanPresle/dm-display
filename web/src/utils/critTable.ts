import type { CriticalInjury } from "@dm-display/shared";
import { critForTotal } from "./criticalInjuries";
import { matchesSearch } from "./textSearch";

/** Rolls added to the d100 per Critical injury already suffered (CRB p. 114). */
export const CRIT_STEP = 10;

/** The Roll column: `01–05`, a single `07`, or `151+` for the open last row. */
export function rangeLabel({ min, max }: CriticalInjury): string {
  if (max === undefined) return `${min}+`;
  const pad = (n: number) => String(n).padStart(2, "0");
  return min === max ? pad(min) : `${pad(min)}–${max < 100 ? pad(max) : max}`;
}

/** The row a d100 `roll` lands on once `suffered` Criticals are added; none without a roll. */
export function highlightedCrit(
  table: readonly CriticalInjury[],
  roll: number | null,
  suffered: number,
): CriticalInjury | undefined {
  if (roll === null) return undefined;
  return critForTotal(table, roll + CRIT_STEP * suffered);
}

/** Rows whose name or description match `query`, in either language; a number is not a roll lookup. */
export const searchCritRows = (
  table: readonly CriticalInjury[],
  query: string,
): CriticalInjury[] =>
  table.filter((row) => matchesSearch(query, [row.name, row.description]));
