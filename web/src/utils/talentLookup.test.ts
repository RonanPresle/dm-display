import type { TalentRecord } from "@dm-display/shared";
import { describe, expect, it } from "vitest";
import { createTalentLookup, EMPTY_TALENT_LOOKUP } from "./talentLookup";

const grit: TalentRecord = {
  id: "grit",
  tier: 1,
  activation: "passive",
  ranked: true,
  isCustom: false,
  en: {
    name: "Grit",
    description: "Increase strain threshold by 1.",
  },
};

describe("createTalentLookup", () => {
  it("resolves a talent by exact id", () => {
    const lookup = createTalentLookup([grit]);
    expect(lookup.get("grit")).toEqual(grit);
  });

  it("returns undefined for an unknown id", () => {
    const lookup = createTalentLookup([grit]);
    expect(lookup.get("toughened")).toBeUndefined();
  });

  it("resolves id case-insensitively with surrounding whitespace", () => {
    const padded: TalentRecord = { ...grit, id: "  Grit " };
    const lookup = createTalentLookup([padded]);
    expect(lookup.get("GRIT")).toEqual(padded);
    expect(lookup.get("  gRiT  ")).toEqual(padded);
  });

  it("exposes EMPTY_TALENT_LOOKUP returning undefined for any id", () => {
    expect(EMPTY_TALENT_LOOKUP).toBeDefined();
    expect(EMPTY_TALENT_LOOKUP.get("grit")).toBeUndefined();
  });
});
