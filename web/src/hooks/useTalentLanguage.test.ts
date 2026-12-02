import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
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
});
