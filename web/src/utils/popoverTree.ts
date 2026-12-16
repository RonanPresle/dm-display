/**
 * The tree of open reference popovers. A popover opened from a reference in
 * the page has no parent; one opened from a reference inside a popover is its
 * child. Every transition is pure: the hook owning the state calls these.
 */
export type PopoverNodeState = {
  id: string;
  /** The popover this one was opened from; null for one opened from a page. */
  parent: string | null;
  pinned: boolean;
};

export type PopoverTree = readonly PopoverNodeState[];

export const EMPTY_TREE: PopoverTree = [];

/** Ids of `id` and every popover below it. */
function subtree(tree: PopoverTree, id: string): Set<string> {
  const ids = new Set([id]);
  // Parents are always opened before their children, so one pass is enough.
  for (const n of tree) if (n.parent && ids.has(n.parent)) ids.add(n.id);
  return ids;
}

/** Ids of `id` and each of its ancestors. */
function ancestry(tree: PopoverTree, id: string): Set<string> {
  const byId = new Map(tree.map((n) => [n.id, n]));
  const ids = new Set<string>();
  for (
    let cur = byId.get(id);
    cur && !ids.has(cur.id);
    cur = cur.parent ? byId.get(cur.parent) : undefined
  )
    ids.add(cur.id);
  return ids;
}

export function isOpen(tree: PopoverTree, id: string): boolean {
  return tree.some((n) => n.id === id);
}

export function isPinned(tree: PopoverTree, id: string): boolean {
  return tree.some((n) => n.id === id && n.pinned);
}

/** Closes `id` and all its descendants. */
export function close(tree: PopoverTree, id: string): PopoverTree {
  const gone = subtree(tree, id);
  return tree.filter((n) => !gone.has(n.id));
}

/**
 * Opens `id` under `parent`. Its unpinned siblings close with their
 * descendants; pinned siblings stay. The same entry may be open elsewhere in
 * the tree: ids name triggers, not entries.
 */
export function open(
  tree: PopoverTree,
  id: string,
  parent: string | null,
): PopoverTree {
  if (isOpen(tree, id)) return tree;
  const replaced = tree
    .filter((n) => n.parent === parent && !n.pinned)
    .reduce<PopoverTree>((acc, n) => close(acc, n.id), tree);
  return [...replaced, { id, parent, pinned: false }];
}

export function setPinned(
  tree: PopoverTree,
  id: string,
  pinned: boolean,
): PopoverTree {
  return tree.map((n) => (n.id === id ? { ...n, pinned } : n));
}

/** Opens `id` if needed and pins it together with all its ancestors. */
export function pin(
  tree: PopoverTree,
  id: string,
  parent: string | null,
): PopoverTree {
  const opened = open(tree, id, parent);
  const chain = ancestry(opened, id);
  return opened.map((n) => (chain.has(n.id) ? { ...n, pinned: true } : n));
}

/** A click on a trigger: pins its chain, or closes it when already pinned. */
export function togglePin(
  tree: PopoverTree,
  id: string,
  parent: string | null,
): PopoverTree {
  return isPinned(tree, id) ? close(tree, id) : pin(tree, id, parent);
}

/**
 * Closes every unpinned popover outside the chain of `active` (the popover
 * the pointer or focus is on): its ancestors, itself and its descendants.
 * With no active popover, every unpinned one closes.
 */
export function pruneOutside(
  tree: PopoverTree,
  active: string | null,
): PopoverTree {
  const keep = new Set<string>();
  if (active !== null && isOpen(tree, active)) {
    for (const id of ancestry(tree, active)) keep.add(id);
    for (const id of subtree(tree, active)) keep.add(id);
  }
  return tree
    .filter((n) => !n.pinned && !keep.has(n.id))
    .reduce<PopoverTree>((acc, n) => close(acc, n.id), tree);
}

/** Closes every unpinned popover (an outside click). */
export function closeUnpinned(tree: PopoverTree): PopoverTree {
  return pruneOutside(tree, null);
}

/** The most recently opened popover, or null. */
export function newest(tree: PopoverTree): string | null {
  return tree.at(-1)?.id ?? null;
}
