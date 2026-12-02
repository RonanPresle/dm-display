import type { TalentRecord } from "@dm-display/shared";
import { describe, expect, it } from "vitest";
import { createTalentLookup } from "./talentLookup";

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
});
