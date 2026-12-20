import type { CriticalInjury } from "@dm-display/shared";
import { matchesSearch } from "./textSearch";

/** Added to the d100 per unhealed Critical injury (CRB p. 114). */
export const CRIT_STEP = 10;

/** The total a d100 `roll` reaches with `unhealed` Critical injuries: +10 each. */
export const critRollTotal = (roll: number, unhealed: number): number =>
  roll + CRIT_STEP * unhealed;

/** The table row for a final total; past the last range, the last row (#340). */
export function critForTotal(
  table: readonly CriticalInjury[],
  total: number,
): CriticalInjury | undefined {
  const hit = table.find(
    (row) => total >= row.min && total <= (row.max ?? Infinity),
  );
  return hit ?? table.at(-1);
}

/** A final total typed by the GM: a positive whole number, else null. */
export function parseCritTotal(input: string): number | null {
  const text = input.trim();
  if (!/^\d+$/.test(text)) return null;
  const total = Number(text);
  return total >= 1 ? total : null;
}

/** The Roll column: `01–05`, a single `07`, or `151+` for the open last row. */
export function rangeLabel({ min, max }: CriticalInjury): string {
  if (max === undefined) return `${min}+`;
  const pad = (n: number) => String(n).padStart(2, "0");
  return min === max ? pad(min) : `${pad(min)}–${max < 100 ? pad(max) : max}`;
}

/** The row a d100 `roll` lands on with `unhealed` Critical injuries; none without a roll. */
export function highlightedCrit(
  table: readonly CriticalInjury[],
  roll: number | null,
  unhealed: number,
): CriticalInjury | undefined {
  if (roll === null) return undefined;
  return critForTotal(table, critRollTotal(roll, unhealed));
}

/** Rows whose name or description match `query`, in either language; a number is not a roll lookup. */
export const searchCritRows = (
  table: readonly CriticalInjury[],
  query: string,
): CriticalInjury[] =>
  table.filter((row) => matchesSearch(query, [row.name, row.description]));
