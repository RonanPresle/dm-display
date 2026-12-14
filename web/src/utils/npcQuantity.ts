export const MIN_QUANTITY = 1;
export const MAX_QUANTITY = 20;

/** The typed quantity as a whole number from 1 to 20; anything else is null. */
export function parseQuantity(text: string): number | null {
  const trimmed = text.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const n = Number(trimmed);
  return n >= MIN_QUANTITY && n <= MAX_QUANTITY ? n : null;
}
