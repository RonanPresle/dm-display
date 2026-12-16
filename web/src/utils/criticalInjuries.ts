import type { CriticalInjury } from "@dm-display/shared";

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
