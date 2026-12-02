import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  TALENT_LANG_STORAGE_KEY,
  useTalentLanguage,
} from "./useTalentLanguage";

const mount = () => renderHook(() => useTalentLanguage());

describe("useTalentLanguage", () => {
  beforeEach(() => localStorage.clear());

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
    const spy = vi
      .spyOn(Storage.prototype, "getItem")
      .mockImplementation(() => {
        throw new Error("denied");
      });
    try {
      expect(mount().result.current[0]).toBe("fr");
    } finally {
      spy.mockRestore();
    }
  });
});
