/**
 * `items` with the one whose `key` is `highlight` first, the others in their
 * order. Unchanged when `highlight` is null or matches nothing.
 */
export function highlightFirst<T>(
  items: readonly T[],
  key: (item: T) => string,
  highlight: string | null,
): T[] {
  const hit =
    highlight === null ? undefined : items.find((i) => key(i) === highlight);
  return hit === undefined
    ? [...items]
    : [hit, ...items.filter((i) => i !== hit)];
}
