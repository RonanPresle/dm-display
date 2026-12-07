import {
  createContext,
  useContext,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
} from "react";

/** Closes one Overlay with its latest `onClose`. */
type CloseOverlay = () => void;

export type OverlayStack = {
  /** Joins the stack on top; the returned function leaves it. */
  join: (close: CloseOverlay) => () => void;
  /** Closes the topmost Overlay; false when none is open. */
  closeTop: () => boolean;
};

/** The shell's Overlay stack, in opening order (GLOSSARY: Overlay). */
export function useOverlayStack(): OverlayStack {
  const stack = useRef<CloseOverlay[]>([]);
  return useMemo(
    () => ({
      join: (close) => {
        stack.current.push(close);
        return () => {
          stack.current = stack.current.filter((c) => c !== close);
        };
      },
      closeTop: () => {
        const top = stack.current.at(-1);
        top?.();
        return top !== undefined;
      },
    }),
    [],
  );
}

const noStack: OverlayStack = {
  join: () => () => {},
  closeTop: () => false,
};

export const OverlayStackContext = createContext(noStack);

/** Puts an open Overlay on the shell's stack so `Escape` closes it in turn. */
export function useOverlay(open: boolean, onClose: () => void) {
  const { join } = useContext(OverlayStackContext);
  const close = useEffectEvent(onClose);
  useEffect(() => (open ? join(close) : undefined), [open, join]);
}
