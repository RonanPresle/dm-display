import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import {
  effectiveTheme,
  loadTheme,
  parseStoredTheme,
  saveTheme,
  THEME_STORAGE_KEY,
  themeBootScript,
} from "./theme";

const memoryStorage = (entries: Record<string, string> = {}) => {
  const map = new Map(Object.entries(entries));
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    map,
  };
};

/** Worked cases: [enabled, stored, systemDark] → theme. */
const CASES = [
  [false, "light", false, "dark"],
  [false, null, false, "dark"],
  [true, null, false, "light"],
  [true, null, true, "dark"],
  [true, "light", true, "light"],
  [true, "dark", false, "dark"],
  [true, "sepia", false, "light"],
  [true, "sepia", true, "dark"],
] as const;

describe("effectiveTheme", () => {
  it.each(CASES)(
    "enabled=%s stored=%s systemDark=%s → %s",
    (enabled, raw, systemDark, expected) => {
      const stored = parseStoredTheme(raw);
      expect(effectiveTheme({ enabled, stored, systemDark })).toBe(expected);
    },
  );
});

describe("parseStoredTheme", () => {
  it("keeps light and dark and treats anything else as no choice", () => {
    expect(parseStoredTheme("light")).toBe("light");
    expect(parseStoredTheme("dark")).toBe("dark");
    expect(parseStoredTheme("Dark")).toBeNull();
    expect(parseStoredTheme(null)).toBeNull();
  });
});

describe("theme storage", () => {
  it("round-trips the GM's choice under its own key", () => {
    const storage = memoryStorage();
    expect(loadTheme(storage)).toBeNull();
    saveTheme("light", storage);
    expect(storage.map.get(THEME_STORAGE_KEY)).toBe("light");
    expect(loadTheme(storage)).toBe("light");
  });
});

describe("themeBootScript", () => {
  /** Runs the inline script against a fake document, storage and system. */
  const boot = (enabled: boolean, raw: string | null, systemDark: boolean) => {
    const html = { dataset: {} as Record<string, string> };
    const storage = memoryStorage(
      raw === null ? {} : { [THEME_STORAGE_KEY]: raw },
    );
    runInNewContext(themeBootScript(enabled), {
      document: { documentElement: html },
      localStorage: storage,
      matchMedia: (q: string) => ({
        matches: q === "(prefers-color-scheme: dark)" && systemDark,
      }),
    });
    return html.dataset.theme;
  };

  it.each(CASES)(
    "applies the same rules: enabled=%s stored=%s systemDark=%s → %s",
    (enabled, raw, systemDark, expected) => {
      expect(boot(enabled, raw, systemDark)).toBe(expected);
    },
  );
});
