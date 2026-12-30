import { describe, expect, it } from "vitest";
import { askingReducer, leaveStep } from "./leavePrompt";

const leave = () => {};

describe("leaveStep", () => {
  it.each([
    [false, false, "leave"],
    [true, false, "ask"],
    [false, true, "stay"],
    [true, true, "stay"],
  ])("dirty %s, saving %s: %s", (dirty, saving, step) => {
    expect(leaveStep({ dirty, saving })).toBe(step);
  });
});

describe("askingReducer", () => {
  const asking = askingReducer(null, { type: "asked", leave });

  it("holds what Discard will do", () => {
    expect(asking).toEqual({ leave });
  });

  it("keeps the last one asked for", () => {
    const other = () => {};
    const next = askingReducer(asking, { type: "asked", leave: other });
    expect(next?.leave).toBe(other);
  });

  it.each(["kept", "stale"] as const)("stops asking once %s", (type) => {
    expect(askingReducer(asking, { type })).toBeNull();
  });
});
