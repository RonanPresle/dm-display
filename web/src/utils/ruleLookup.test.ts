import type { RuleEntry, SharedRules } from "@dm-display/shared";
import { describe, expect, it } from "vitest";
import { createRuleLookup, EMPTY_RULE_LOOKUP } from "./ruleLookup";

const pierce: RuleEntry = {
  id: "pierce",
  name: "Pierce",
  description: "Ignores points of soak equal to rating.",
};

const sampleRules: SharedRules = {
  qualities: {
    type: "qualities",
    label: "Weapon Qualities",
    entries: [pierce],
  },
};

describe("createRuleLookup", () => {
  it("resolves a rule entry by exact type and id", () => {
    const lookup = createRuleLookup(sampleRules);
    expect(lookup.get("qualities", "pierce")).toEqual({
      type: "qualities",
      typeLabel: "Weapon Qualities",
      entry: pierce,
    });
  });

  it("resolves type and id case-insensitively with surrounding whitespace", () => {
    const lookup = createRuleLookup(sampleRules);
    expect(lookup.get("QUALITIES", "PIERCE")).toEqual({
      type: "qualities",
      typeLabel: "Weapon Qualities",
      entry: pierce,
    });
    expect(lookup.get("  Qualities ", " pierce ")).toEqual({
      type: "qualities",
      typeLabel: "Weapon Qualities",
      entry: pierce,
    });
  });

  it("returns undefined for unknown types, unknown ids, and EMPTY_RULE_LOOKUP", () => {
    const lookup = createRuleLookup(sampleRules);
    expect(lookup.get("talents", "pierce")).toBeUndefined();
    expect(lookup.get("qualities", "accurate")).toBeUndefined();
    expect(createRuleLookup({}).get("qualities", "pierce")).toBeUndefined();
    expect(EMPTY_RULE_LOOKUP).toBeDefined();
    expect(EMPTY_RULE_LOOKUP.get("qualities", "pierce")).toBeUndefined();
  });
});
