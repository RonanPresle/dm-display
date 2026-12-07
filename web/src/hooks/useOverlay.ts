import { createContext, useContext, useEffect, useMemo, useRef } from "react";

type Close = { current: () => void };

export type OverlayStack = {
  /** Joins the stack on top; the returned function leaves it. */
  join: (close: Close) => () => void;
  /** Closes the topmost Overlay, if any. */
  closeTop: () => void;
};

/** The shell's Overlay stack, in opening order (GLOSSARY: Overlay). */
export function useOverlayStack(): OverlayStack {
  const stack = useRef<Close[]>([]);
  return useMemo(
    () => ({
      join: (close) => {
        stack.current.push(close);
        return () => {
          stack.current = stack.current.filter((c) => c !== close);
        };
      },
      closeTop: () => stack.current.at(-1)?.current(),
    }),
    [],
  );
}

const noStack: OverlayStack = { join: () => () => {}, closeTop: () => {} };

export const OverlayStackContext = createContext(noStack);

/** Puts an open Overlay on the shell's stack so `Escape` closes it in turn. */
export function useOverlay(open: boolean, onClose: () => void) {
  const { join } = useContext(OverlayStackContext);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => (open ? join(close) : undefined), [open, join]);
}
