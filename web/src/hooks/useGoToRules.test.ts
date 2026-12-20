import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useGoToRules } from "./useGoToRules";

describe("useGoToRules", () => {
  // The drawer's Skill cards read their go-to unfolding only when they mount.
  it("changes the drawer key on a go-to while the drawer is open", () => {
    const { result } = renderHook(() =>
      useGoToRules(true, vi.fn<() => void>()),
    );
    act(() => result.current.goToRules({ type: "skills", id: "cool" }));
    const first = result.current.drawerKey;
    act(() => result.current.goToRules({ type: "skills", id: "athletics" }));
    expect(result.current.drawerKey).not.toBe(first);
    expect(result.current.drawerFocus).toEqual({
      type: "skills",
      id: "athletics",
    });
  });
});
