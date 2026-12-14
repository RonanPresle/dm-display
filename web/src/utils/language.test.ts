import { describe, expect, it } from "vitest";
import {
  LANGUAGE_STORAGE_KEY,
  loadLanguage,
  parseStoredLanguage,
  saveLanguage,
} from "./language";

const memoryStorage = (entries: Record<string, string> = {}) => {
  const data = new Map(Object.entries(entries));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    data,
  };
};

describe("parseStoredLanguage", () => {
  it("keeps a known Language", () => {
    expect(parseStoredLanguage("en")).toBe("en");
    expect(parseStoredLanguage("fr")).toBe("fr");
  });

  it.each([null, "", "EN", "de", '"en"'])(
    "falls back to French for %j",
    (raw) => expect(parseStoredLanguage(raw)).toBe("fr"),
  );
});

describe("loadLanguage and saveLanguage", () => {
  it("is French on first load and keeps the saved choice", () => {
    const storage = memoryStorage();
    expect(loadLanguage(storage)).toBe("fr");
    saveLanguage("en", storage);
    expect(storage.data.get(LANGUAGE_STORAGE_KEY)).toBe("en");
    expect(loadLanguage(storage)).toBe("en");
  });

  it("is French when storage is blocked", () => {
    const blocked = {
      getItem: (): string | null => {
        throw new Error("denied");
      },
    };
    expect(loadLanguage(blocked)).toBe("fr");
  });
});
