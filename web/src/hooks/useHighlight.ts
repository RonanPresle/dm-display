import { useEffect } from "react";

const STEPS: Partial<Record<string, number>> = { ArrowDown: 1, ArrowUp: -1 };

/** The option an arrow key moves to, wrapping around; `null` for other keys. */
export function steppedHighlight(
  key: string,
  highlight: number,
  length: number,
): number | null {
  const step = STEPS[key];
  if (step === undefined) return null;
  const n = length || 1;
  return (highlight + step + n) % n;
}

/** Keeps option `${listId}-${highlight}` of a list box in view. */
export function useScrollToHighlight(listId: string, highlight: number) {
  useEffect(() => {
    // jsdom has no layout, hence no scrolling.
    document
      .getElementById(`${listId}-${highlight}`)
      ?.scrollIntoView?.({ block: "nearest" });
  }, [listId, highlight]);
}
