import { describe, expect, it } from "vitest";
import { createFakeTimers } from "../test/fakeTimers";
import { CLOSE_DELAY_MS, createPopoverStore } from "./usePopoverTree";

/** A store on a manual clock, plus readers of its open and pinned ids. */
function setup() {
  const timers = createFakeTimers();
  const store = createPopoverStore(timers);
  const { actions: a } = store;
  const open = () => store.getTree().map((n) => n.id);
  const pinned = () =>
    store
      .getTree()
      .filter((n) => n.pinned)
      .map((n) => n.id);
  /** Hovers the trigger `id` inside popover `parent` (null: the page). */
  const hover = (id: string, parent: string | null) =>
    a.enter(id, parent, true);
  return { timers, store, a, open, pinned, hover };
}

describe("popover store", () => {
  it("opens a popover when the pointer enters its trigger", () => {
    const { store, hover, open } = setup();
    hover("a", null);
    expect(open()).toEqual(["a"]);
    expect(store.getStatus("a")).toBe("open");
    expect(store.getStatus("b")).toBe("closed");
  });

  it("does not open anything when the pointer enters a popup", () => {
    const { a, open } = setup();
    a.enter("a", null, false);
    expect(open()).toEqual([]);
  });

  it("closes an unpinned popover 200 ms after the pointer leaves", () => {
    const { timers, a, hover, open } = setup();
    hover("a", null);
    a.leave("a");
    timers.advance(CLOSE_DELAY_MS - 1);
    expect(open()).toEqual(["a"]);
    timers.advance(1);
    expect(open()).toEqual([]);
  });

  it("keeps the popover when the pointer moves from trigger into it", () => {
    const { timers, a, hover, open } = setup();
    hover("a", null);
    a.leave("a");
    a.enter("a", null, false);
    timers.advance(500);
    expect(open()).toEqual(["a"]);
  });

  it("opens a child under its parent, down a chain with no depth cap", () => {
    const { hover, open } = setup();
    const ids = Array.from({ length: 30 }, (_, i) => `n${i}`);
    ids.forEach((id, i) => hover(id, i === 0 ? null : `n${i - 1}`));
    expect(open()).toEqual(ids);
  });

  it("lets the same entry reappear deeper, under another trigger id", () => {
    const { hover, open } = setup();
    hover("a", null);
    hover("a/a", "a");
    expect(open()).toEqual(["a", "a/a"]);
  });

  it("keeps the hovered chain open after the grace and closes the rest", () => {
    const { timers, a, hover, open } = setup();
    hover("a", null);
    hover("b", "a");
    hover("c", "b");
    a.leave("c");
    a.enter("b", null, false);
    timers.advance(CLOSE_DELAY_MS);
    expect(open()).toEqual(["a", "b", "c"]);
    a.leave("b");
    timers.advance(CLOSE_DELAY_MS);
    expect(open()).toEqual([]);
  });

  it("replaces an unpinned sibling and its descendants", () => {
    const { hover, open } = setup();
    hover("a", null);
    hover("b", "a");
    hover("c", "b");
    hover("d", null);
    expect(open()).toEqual(["d"]);
  });

  it("keeps a pinned sibling and its children when another opens", () => {
    const { a, hover, open } = setup();
    a.togglePin("a", null);
    hover("b", "a");
    hover("c", null);
    expect(open()).toEqual(["a", "b", "c"]);
  });

  it("pins a nested popover together with every ancestor", () => {
    const { store, a, hover, pinned } = setup();
    hover("a", null);
    hover("b", "a");
    a.togglePin("c", "b");
    expect(pinned()).toEqual(["a", "b", "c"]);
    expect(store.getStatus("c")).toBe("pinned");
  });

  it("closes the child when the pointer leaves, keeping a pinned parent", () => {
    const { timers, a, hover, open } = setup();
    a.togglePin("a", null);
    hover("b", "a");
    a.leave("b");
    timers.advance(CLOSE_DELAY_MS);
    expect(open()).toEqual(["a"]);
  });

  it("closes a pinned popover and its children on a second click, keeping ancestors pinned", () => {
    const { a, hover, open, pinned } = setup();
    hover("a", null);
    hover("b", "a");
    a.togglePin("c", "b");
    a.togglePin("b", "a");
    expect(open()).toEqual(["a"]);
    expect(pinned()).toEqual(["a"]);
  });

  it("✕ closes the popover and its descendants, then prunes the rest of the chain", () => {
    const { timers, a, hover, open } = setup();
    a.togglePin("x", null);
    hover("a", null);
    hover("b", "a");
    hover("c", "b");
    a.close("b");
    expect(open()).toEqual(["x", "a"]);
    timers.advance(CLOSE_DELAY_MS);
    expect(open()).toEqual(["x"]);
  });

  it("closeAll closes every popover, pinned ones too, and cancels a pending prune", () => {
    const { timers, store, a, hover, open } = setup();
    a.togglePin("a", null);
    hover("b", "a");
    a.leave("b");
    a.closeAll();
    expect(open()).toEqual([]);
    hover("c", null);
    timers.advance(CLOSE_DELAY_MS);
    expect(store.getStatus("c")).toBe("open");
  });

  it("closeUnpinned closes every unpinned popover, an outside click", () => {
    const { store, a, hover, open } = setup();
    a.togglePin("a", null);
    hover("b", "a");
    hover("c", null);
    store.closeUnpinned();
    expect(open()).toEqual(["a"]);
  });

  it("notifies subscribers only when the tree changes", () => {
    const { store, hover } = setup();
    let calls = 0;
    const unsubscribe = store.subscribe(() => calls++);
    hover("a", null);
    hover("a", null);
    unsubscribe();
    hover("b", null);
    expect(calls).toBe(1);
  });
});
