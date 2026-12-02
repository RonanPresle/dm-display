import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  TALENT_LANG_STORAGE_KEY,
  useTalentLanguage,
} from "./useTalentLanguage";

const mount = () => renderHook(() => useTalentLanguage());

describe("useTalentLanguage", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it("defaults to fr when localStorage is empty", () => {
    expect(mount().result.current[0]).toBe("fr");
  });

  it("restores persisted en from localStorage", () => {
    localStorage.setItem(TALENT_LANG_STORAGE_KEY, "en");
    expect(mount().result.current[0]).toBe("en");
  });

  it("falls back to fr on invalid storage value or getItem error", () => {
    localStorage.setItem(TALENT_LANG_STORAGE_KEY, "de");
    expect(mount().result.current[0]).toBe("fr");
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("denied");
    });
    expect(mount().result.current[0]).toBe("fr");
  });

  it("persists changes to localStorage and ignores setItem errors", () => {
    const { result } = mount();
    act(() => result.current[1]("en"));
    expect(result.current[0]).toBe("en");
    expect(localStorage.getItem(TALENT_LANG_STORAGE_KEY)).toBe("en");
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    act(() => result.current[1]("fr"));
    expect(result.current[0]).toBe("fr");
  });
});
