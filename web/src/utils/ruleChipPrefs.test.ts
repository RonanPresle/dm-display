import { describe, expect, it } from "vitest";
import {
  RULE_CHIP_STORAGE_KEY,
  loadRuleChip,
  parseStoredRuleChip,
  saveRuleChip,
} from "./ruleChipPrefs";

const memoryStorage = (entries: Record<string, string> = {}) => {
  const data = new Map(Object.entries(entries));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
};

describe("parseStoredRuleChip", () => {
  it("keeps a known chip", () => {
    expect(parseStoredRuleChip("qualities")).toBe("qualities");
    expect(parseStoredRuleChip("states")).toBe("states");
  });

  it.each([null, "", "all", "Qualities", '"qualities"', "toString"])(
    "opens on États for %j",
    (raw) => expect(parseStoredRuleChip(raw)).toBe("states"),
  );
});

describe("the last chip used", () => {
  it("is États the first time", () => {
    expect(loadRuleChip(memoryStorage())).toBe("states");
  });

  it("comes back as saved", () => {
    const storage = memoryStorage();
    saveRuleChip("qualities", storage);
    expect(loadRuleChip(storage)).toBe("qualities");
    expect(storage.getItem(RULE_CHIP_STORAGE_KEY)).toBe("qualities");
  });
});
