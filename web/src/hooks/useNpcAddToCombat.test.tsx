import type { NpcRecord } from "@dm-display/shared";
import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ADDED_MS, useNpcAddToCombat } from "./useNpcAddToCombat";

const npc = (id: string) => ({ id }) as NpcRecord;
const A = npc("w/a");
const B = npc("w/b");

describe("useNpcAddToCombat", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("offers nothing when the caller cannot add", () => {
    const { result } = renderHook(() => useNpcAddToCombat(undefined));
    expect(result.current).toBeUndefined();
  });

  it("keeps one quantity per NPC, valid only from 1 to 20", () => {
    const { result } = renderHook(() => useNpcAddToCombat(vi.fn()));
    expect(result.current?.(A)).toMatchObject({ value: "1", valid: true });
    act(() => {
      result.current?.(A).onChange("21");
    });
    expect(result.current?.(A)).toMatchObject({ value: "21", valid: false });
    expect(result.current?.(B)).toMatchObject({ value: "1", valid: true });
  });

  it("adds N copies, resets the quantity and flashes for 1.5 s", () => {
    const onAdd = vi.fn<(npc: NpcRecord, count: number) => void>();
    const { result } = renderHook(() => useNpcAddToCombat(onAdd));
    act(() => {
      result.current?.(A).onChange("4");
    });
    act(() => {
      result.current?.(A).onAdd();
    });
    expect(onAdd).toHaveBeenCalledWith(A, 4);
    expect(result.current?.(A)).toMatchObject({ value: "1", added: 4 });
    expect(result.current?.(B).added).toBeNull();
    act(() => {
      vi.advanceTimersByTime(1499);
    });
    expect(result.current?.(A).added).toBe(4);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current?.(A).added).toBeNull();
  });

  it("still clears the flash after a StrictMode mount", () => {
    const { result } = renderHook(() => useNpcAddToCombat(vi.fn()), {
      wrapper: StrictMode,
    });
    act(() => {
      result.current?.(A).onAdd();
    });
    expect(result.current?.(A).added).toBe(1);
    act(() => {
      vi.advanceTimersByTime(ADDED_MS);
    });
    expect(result.current?.(A).added).toBeNull();
  });

  it("does not add an invalid quantity and restarts the flash on re-add", () => {
    const onAdd = vi.fn<(npc: NpcRecord, count: number) => void>();
    const { result } = renderHook(() => useNpcAddToCombat(onAdd));
    act(() => {
      result.current?.(A).onChange("0");
    });
    act(() => {
      result.current?.(A).onAdd();
    });
    expect(onAdd).not.toHaveBeenCalled();
    act(() => {
      result.current?.(A).onChange("2");
    });
    act(() => {
      result.current?.(A).onAdd();
    });
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    act(() => {
      result.current?.(A).onAdd();
    });
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(result.current?.(A).added).toBe(1);
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(result.current?.(A).added).toBeNull();
  });
});
