import { describe, expect, it } from "vitest";
import * as T from "./popoverTree";

const ids = (t: T.PopoverTree) => t.map((n) => n.id);
const build = (...steps: [string, string | null][]) =>
  steps.reduce((t, [id, p]) => T.open(t, id, p), T.EMPTY_TREE);

describe("popoverTree", () => {
  it("opens a child under its parent and keeps the parent", () => {
    expect(ids(build(["a", null], ["b", "a"]))).toEqual(["a", "b"]);
  });

  it("replaces an unpinned sibling and its descendants", () => {
    const t = build(["a", null], ["b", "a"], ["c", "b"]);
    expect(ids(T.open(t, "d", null))).toEqual(["d"]);
  });

  it("keeps a pinned sibling and its children", () => {
    const t = T.setPinned(build(["a", null], ["b", "a"]), "a", true);
    expect(ids(T.open(t, "c", null))).toEqual(["a", "b", "c"]);
  });

  it("has no depth cap", () => {
    const chain = Array.from(
      { length: 30 },
      (_, i): [string, string | null] => [
        `n${i}`,
        i === 0 ? null : `n${i - 1}`,
      ],
    );
    expect(build(...chain)).toHaveLength(30);
  });

  it("close removes the popover and its descendants only", () => {
    const t = build(["a", null], ["b", "a"], ["c", "b"], ["d", "a"]);
    expect(ids(T.close(t, "b"))).toEqual(["a", "d"]);
  });

  it("pruneOutside keeps the active chain and pinned ones", () => {
    const t = [
      ...T.setPinned(build(["x", null]), "x", true),
      ...build(["a", null], ["b", "a"], ["c", "b"]),
    ];
    expect(ids(T.pruneOutside(t, "b"))).toEqual(["x", "a", "b", "c"]);
    expect(ids(T.pruneOutside(t, null))).toEqual(["x"]);
  });

  it("closeUnpinned and newest", () => {
    const t = build(["a", null], ["b", null]);
    expect(T.newest(t)).toBe("b");
    expect(T.closeUnpinned(t)).toEqual([]);
    expect(T.newest(T.EMPTY_TREE)).toBeNull();
  });

  it("pin opens the popover and pins it with every ancestor", () => {
    const t = T.setPinned(build(["a", null], ["b", "a"]), "a", true);
    const withD = T.pin(T.setPinned(T.open(t, "d", "a"), "d", false), "d", "a");
    expect(T.isPinned(withD, "b")).toBe(false);
    const pinned = T.pin(build(["a", null], ["b", "a"], ["c", "b"]), "c", "b");
    expect(pinned.filter((n) => n.pinned).map((n) => n.id)).toEqual([
      "a",
      "b",
      "c",
    ]);
    const fresh = T.pin(T.EMPTY_TREE, "x", null);
    expect(fresh).toEqual([{ id: "x", parent: null, pinned: true }]);
  });

  it("togglePin closes a pinned popover with its children, keeping ancestors", () => {
    const t = T.pin(build(["a", null], ["b", "a"], ["c", "b"]), "c", "b");
    const next = T.togglePin(t, "b", "a");
    expect(next.map((n) => n.id)).toEqual(["a"]);
    expect(T.isPinned(next, "a")).toBe(true);
  });
});
