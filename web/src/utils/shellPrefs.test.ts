import { describe, expect, it } from "vitest";
import {
  REFERENCES_STORAGE_KEY,
  loadReferences,
  saveReferences,
  PAGE_STORAGE_KEY,
  WORLD_STORAGE_KEY,
  loadPage,
  loadWorld,
  parseStoredPage,
  parseStoredWorld,
  savePage,
  saveWorld,
} from "./shellPrefs";

const memoryStorage = (entries: Record<string, string> = {}) => {
  const data = new Map(Object.entries(entries));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    data,
  };
};
const throwingStorage = {
  getItem: (): string | null => {
    throw new Error("denied");
  },
  setItem: () => {
    throw new Error("denied");
  },
};

describe("parseStoredPage", () => {
  it("keeps a known Page id", () => {
    expect(parseStoredPage("npcs")).toBe("npcs");
    expect(parseStoredPage("images")).toBe("images");
  });

  it.each([null, "", "rules", "NPCS", '"npcs"', "toString"])(
    "falls back to Scénario for %j",
    (raw) => expect(parseStoredPage(raw)).toBe("scenario"),
  );
});

describe("parseStoredWorld", () => {
  it("keeps a stored World name, even one not loaded yet", () => {
    expect(parseStoredWorld("eberron")).toBe("eberron");
  });

  it.each([null, "", "   "])("means all Worlds for %j", (raw) =>
    expect(parseStoredWorld(raw)).toBe(""),
  );
});

describe("stored Page and World", () => {
  it("round-trips through the injected storage under separate keys", () => {
    const storage = memoryStorage();
    savePage("talents", storage);
    saveWorld("faerun", storage);
    expect(storage.data.get(PAGE_STORAGE_KEY)).toBe("talents");
    expect(storage.data.get(WORLD_STORAGE_KEY)).toBe("faerun");
    expect(loadPage(storage)).toBe("talents");
    expect(loadWorld(storage)).toBe("faerun");
  });

  it("uses the dm-display v1 keys", () => {
    expect(PAGE_STORAGE_KEY).toBe("dm-display:page:v1");
    expect(WORLD_STORAGE_KEY).toBe("dm-display:world:v1");
  });

  it("falls back to defaults and ignores writes when storage throws", () => {
    expect(loadPage(throwingStorage)).toBe("scenario");
    expect(loadWorld(throwingStorage)).toBe("");
    expect(() => savePage("combat", throwingStorage)).not.toThrow();
    expect(() => saveWorld("faerun", throwingStorage)).not.toThrow();
  });
});

describe("stored References column choice", () => {
  it("is unset until the GM toggles it", () => {
    expect(loadReferences(memoryStorage())).toBeNull();
  });

  it("round-trips shown and hidden, ignoring garbage", () => {
    const s = memoryStorage();
    saveReferences(false, s);
    expect(loadReferences(s)).toBe(false);
    saveReferences(true, s);
    expect(loadReferences(s)).toBe(true);
    expect(
      loadReferences(memoryStorage({ [REFERENCES_STORAGE_KEY]: "x" })),
    ).toBeNull();
  });
});
