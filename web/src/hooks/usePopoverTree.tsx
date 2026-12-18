import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import * as T from "../utils/popoverTree";
import { browserTimers, type Timers } from "../utils/timers";
import { useOverlay } from "./useOverlay";

/** How long an unpinned popover outlives the pointer leaving its chain. */
export const CLOSE_DELAY_MS = 200;
/** Marks a popover's trigger and its popup, for the outside-click check. */
export const POPOVER_ATTR = "data-popover-id";

export type PopoverTreeApi = {
  tree: T.PopoverTree;
  /** Pointer or focus reaches a trigger (`parent` is its popover) or popup. */
  enter: (id: string, parent: string | null, isTrigger: boolean) => void;
  /** Pointer or focus leaves; unpinned popovers outside the chain close soon. */
  leave: (id: string) => void;
  /** A click on a trigger: pin, or close when already pinned. */
  togglePin: (id: string, parent: string | null) => void;
  /** ✕ */
  close: (id: string) => void;
  /** Closes every popover, pinned ones too (a go-to link). */
  closeAll: () => void;
};

/** Holds the popover tree; every decision is in `utils/popoverTree`. */
export function usePopoverTree(
  resetKey: unknown,
  timers: Timers = browserTimers,
): PopoverTreeApi {
  // A new `resetKey` (the Page, the Rules drawer closing) closes every popover,
  // pinned ones too. The state remembers the key it belongs to, so a tree of an
  // earlier key never shows: resetting during render alone could be undone by
  // a replayed stale state. The render-phase reset then drops it for good.
  const [state, setState] = useState({ key: resetKey, tree: T.EMPTY_TREE });
  const tree = Object.is(state.key, resetKey) ? state.tree : T.EMPTY_TREE;
  if (!Object.is(state.key, resetKey)) {
    setState({ key: resetKey, tree: T.EMPTY_TREE });
  }
  const setTree = useCallback(
    (next: (t: T.PopoverTree) => T.PopoverTree) =>
      setState((s) => ({
        key: resetKey,
        tree: next(Object.is(s.key, resetKey) ? s.tree : T.EMPTY_TREE),
      })),
    [resetKey],
  );
  const active = useRef<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const cancel = useCallback(
    () => timers.clearTimeout(timer.current),
    [timers],
  );

  const enter = useCallback(
    (id: string, parent: string | null, isTrigger: boolean) => {
      cancel();
      active.current = id;
      if (isTrigger) setTree((t) => T.open(t, id, parent));
    },
    [cancel, setTree],
  );
  const schedulePrune = useCallback(() => {
    cancel();
    timer.current = timers.setTimeout(
      () => setTree((t) => T.pruneOutside(t, active.current)),
      CLOSE_DELAY_MS,
    );
  }, [cancel, setTree, timers]);
  const leave = useCallback(
    (id: string) => {
      if (active.current === id) active.current = null;
      schedulePrune();
    },
    [schedulePrune],
  );
  const togglePin = useCallback(
    (id: string, parent: string | null) => {
      setTree((t) => T.togglePin(t, id, parent));
    },
    [setTree],
  );
  const close = useCallback(
    (id: string) => {
      setTree((t) => T.close(t, id));
      // The pointer was on the closed popover and no leave event will follow:
      // what is left of the chain gets the usual delay to be re-entered.
      active.current = null;
      schedulePrune();
    },
    [schedulePrune, setTree],
  );

  const closeAll = useCallback(() => {
    active.current = null;
    cancel();
    setTree(() => T.EMPTY_TREE);
  }, [cancel, setTree]);

  const anyOpen = tree.length > 0;
  useEffect(() => {
    if (!anyOpen) return;
    // The outside click comes from the document; Escape from the Overlay stack.
    const onPointerDown = (e: PointerEvent) => {
      const inside =
        e.target instanceof Element && e.target.closest(`[${POPOVER_ATTR}]`);
      if (!inside) setTree(T.closeUnpinned);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [anyOpen, setTree]);
  useEffect(() => cancel, [cancel]);

  return useMemo(
    () => ({ tree, enter, leave, togglePin, close, closeAll }),
    [tree, enter, leave, togglePin, close, closeAll],
  );
}

export const PopoverTreeContext = createContext<PopoverTreeApi | null>(null);
/** The popover whose body is being rendered; null on the page itself. */
export const PopoverParentContext = createContext<string | null>(null);

/** The tree every reference popover below it belongs to. */
export function PopoverTreeProvider(p: {
  /** Changing it closes every popover. */
  resetKey: unknown;
  timers?: Timers;
  children: ReactNode;
}) {
  const api = usePopoverTree(p.resetKey, p.timers);
  return (
    <PopoverTreeContext value={api}>
      {api.tree.map((node) => (
        <PopoverOverlay key={node.id} id={node.id} close={api.close} />
      ))}
      {p.children}
    </PopoverTreeContext>
  );
}

/** Puts one open popover on the Overlay stack, in opening order. */
function PopoverOverlay(p: { id: string; close: PopoverTreeApi["close"] }) {
  useOverlay(true, () => p.close(p.id));
  return null;
}
