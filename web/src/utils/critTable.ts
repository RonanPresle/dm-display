import type { CriticalInjury } from "@dm-display/shared";
import { matchesSearch } from "./textSearch";

/** Rolls added to the d100 per Critical injury already suffered (CRB p. 114). */
export const CRIT_STEP = 10;

/**
 * The Roll column: `01–05`, a single `07`, or `151+` for the open last row.
 * With `suffered` Criticals it is the d100 roll that lands on the row once
 * `CRIT_STEP` per Critical is added; `—` when no roll can reach it any more.
 */
export function rangeLabel(
  { min, max }: CriticalInjury,
  suffered: number,
): string {
  const shift = CRIT_STEP * suffered;
  const from = Math.max(min - shift, 1);
  if (max === undefined) return `${from}+`;
  const to = max - shift;
  if (to < 1) return "—";
  const pad = (n: number) => String(n).padStart(2, "0");
  return from === to ? pad(from) : `${pad(from)}–${to < 100 ? pad(to) : to}`;
}

/** Rows whose name or description match `query`, in either language; a number is not a roll lookup. */
export const searchCritRows = (
  table: readonly CriticalInjury[],
  query: string,
): CriticalInjury[] =>
  table.filter((row) => matchesSearch(query, [row.name, row.description]));
