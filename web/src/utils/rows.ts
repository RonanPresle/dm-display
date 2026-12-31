/** The rows of an editor's lists, told apart by `key` while they are edited. */

/** `list` with the row `key` changed, or gone with no `part`. */
export const editedRows = <R extends { key: number }>(
  list: R[],
  key: number,
  part: Partial<R> | null,
): R[] =>
  part === null
    ? list.filter((row) => row.key !== key)
    : list.map((row) => (row.key === key ? { ...row, ...part } : row));

export const newKey = (list: readonly { key: number }[]) =>
  Math.max(-1, ...list.map((row) => row.key)) + 1;
