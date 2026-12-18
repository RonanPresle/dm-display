import {
  createContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import * as T from "../utils/popoverTree";
import { browserTimers, type Timers } from "../utils/timers";
import { useOverlay } from "./useOverlay";

/** How long an unpinned popover outlives the pointer leaving its chain. */
export const CLOSE_DELAY_MS = 200;
/** Marks a popover's trigger and its popup, for the outside-click check. */
export const POPOVER_ATTR = "data-popover-id";

export type PopoverActions = {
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

export type PopoverStatus = "closed" | "open" | "pinned";

/** External store of the popover tree; each Popover reads only its own slice. */
export type PopoverStore = {
  actions: PopoverActions;
  subscribe: (listener: () => void) => () => void;
  getTree: () => T.PopoverTree;
  /** The status of one popover: a primitive, so unrelated ones never re-render. */
  getStatus: (id: string) => PopoverStatus;
  /** Outside click: unpinned popovers close. */
  closeUnpinned: () => void;
  /** Closes every popover when `key` differs from the last one seen. */
  resetFor: (key: unknown) => void;
  dispose: () => void;
};

/** Holds the popover tree; every decision is in `utils/popoverTree`. */
export function createPopoverStore(
  initialKey: unknown,
  timers: Timers,
): PopoverStore {
  let tree: T.PopoverTree = T.EMPTY_TREE;
  let key = initialKey;
  const listeners = new Set<() => void>();
  const setTree = (next: (t: T.PopoverTree) => T.PopoverTree) => {
    const value = next(tree);
    if (value === tree) return;
    tree = value;
    for (const l of listeners) l();
  };
  let active: string | null = null;
  let timer: number | undefined;
  const cancel = () => timers.clearTimeout(timer);
  const schedulePrune = () => {
    cancel();
    timer = timers.setTimeout(
      () => setTree((t) => T.pruneOutside(t, active)),
      CLOSE_DELAY_MS,
    );
  };
  const actions: PopoverActions = {
    enter: (id, parent, isTrigger) => {
      cancel();
      active = id;
      if (isTrigger) setTree((t) => T.open(t, id, parent));
    },
    leave: (id) => {
      if (active === id) active = null;
      schedulePrune();
    },
    togglePin: (id, parent) => {
      setTree((t) => T.togglePin(t, id, parent));
    },
    close: (id) => {
      setTree((t) => T.close(t, id));
      // The pointer was on the closed popover and no leave event will follow:
      // what is left of the chain gets the usual delay to be re-entered.
      active = null;
      schedulePrune();
    },
    closeAll: () => {
      active = null;
      cancel();
      setTree(() => T.EMPTY_TREE);
    },
  };
  return {
    actions,
    subscribe: (l) => {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
    getTree: () => tree,
    getStatus: (id) =>
      T.isPinned(tree, id) ? "pinned" : T.isOpen(tree, id) ? "open" : "closed",
    closeUnpinned: () => setTree(T.closeUnpinned),
    resetFor: (next) => {
      if (Object.is(key, next)) return;
      key = next;
      actions.closeAll();
    },
    dispose: cancel,
  };
}

/** Never changes identity: reading it does not subscribe to the tree. */
export const PopoverActionsContext = createContext<PopoverActions | null>(null);
export const PopoverStoreContext = createContext<PopoverStore | null>(null);
/** The popover whose body is being rendered; null on the page itself. */
export const PopoverParentContext = createContext<string | null>(null);

/** Re-renders its caller only when the status of popover `id` changes. */
export function usePopoverStatus(
  store: PopoverStore,
  id: string,
): PopoverStatus {
  return useSyncExternalStore(
    store.subscribe,
    () => store.getStatus(id),
    () => "closed",
  );
}

/** Timers that always call the clock the ref holds now. */
const timersFrom = (now: () => Timers): Timers => ({
  setTimeout: (fn, ms) => now().setTimeout(fn, ms),
  clearTimeout: (h) => now().clearTimeout(h),
  requestFrame: (fn) => now().requestFrame(fn),
  cancelFrame: (h) => now().cancelFrame(h),
});

/** The tree every reference popover below it belongs to. */
export function PopoverTreeProvider(p: {
  /** Changing it closes every popover. */
  resetKey: unknown;
  timers?: Timers;
  children: ReactNode;
}) {
  // The store lives as long as the tree; it reads the clock through a ref.
  const timers = p.timers ?? browserTimers;
  const clockRef = useRef(timers);
  useLayoutEffect(() => {
    clockRef.current = timers;
  }, [timers]);
  // oxlint-disable-next-line react/refs -- the ref is read only when a timer is set, never during render
  const [store] = useState(() =>
    createPopoverStore(
      p.resetKey,
      timersFrom(() => clockRef.current),
    ),
  );
  // Before paint, so no frame shows a popover of the previous key.
  useLayoutEffect(() => {
    store.resetFor(p.resetKey);
  }, [store, p.resetKey]);
  useEffect(() => store.dispose, [store]);
  const tree = useSyncExternalStore(store.subscribe, store.getTree);
  const anyOpen = tree.length > 0;
  useEffect(() => {
    if (!anyOpen) return;
    // The outside click comes from the document; Escape from the Overlay stack.
    const onPointerDown = (e: PointerEvent) => {
      const inside =
        e.target instanceof Element && e.target.closest(`[${POPOVER_ATTR}]`);
      if (!inside) store.closeUnpinned();
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [anyOpen, store]);
  return (
    <PopoverStoreContext value={store}>
      <PopoverActionsContext value={store.actions}>
        {tree.map((node) => (
          <PopoverOverlay
            key={node.id}
            id={node.id}
            close={store.actions.close}
          />
        ))}
        {p.children}
      </PopoverActionsContext>
    </PopoverStoreContext>
  );
}

/** Puts one open popover on the Overlay stack, in opening order. */
function PopoverOverlay(p: { id: string; close: PopoverActions["close"] }) {
  useOverlay(true, () => p.close(p.id));
  return null;
}
