import type { RuleEntry, SharedRules, TalentRecord } from "@dm-display/shared";
import { describe, expect, it } from "vitest";
import {
  createRuleLookup,
  ruleCategories,
  EMPTY_RULE_LOOKUP,
  withTalentLookup,
} from "./ruleLookup";
import { CATALOGS } from "../i18n/catalog";
import { createTalentLookup } from "./talentLookup";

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
      entry: pierce,
    });
  });

  it("resolves type and id case-insensitively with surrounding whitespace", () => {
    const lookup = createRuleLookup(sampleRules);
    expect(lookup.get("QUALITIES", "PIERCE")).toEqual({
      type: "qualities",
      entry: pierce,
    });
    expect(lookup.get("  Qualities ", " pierce ")).toEqual({
      type: "qualities",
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

const adversary: TalentRecord = {
  id: "adversary",
  tier: 3,
  activation: "passive",
  ranked: true,
  isCustom: false,
  name: { fr: "Adversaire", en: "Adversary" },
  description: "Augmente la difficulté.",
};

describe("withTalentLookup", () => {
  it("exposes getTalent while delegating regular rule types", () => {
    const base = createRuleLookup(sampleRules);
    const lookup = withTalentLookup(base, createTalentLookup([adversary]));
    expect(lookup.getTalent("ADVERSARY")).toEqual(adversary);
    expect(lookup.getTalent("missing")).toBeUndefined();
    expect(lookup.get("qualities", "pierce")?.entry).toEqual(pierce);
  });
});

describe("ruleCategories", () => {
  it("lists Skills as a Rule kind after states and qualities, dropping empty kinds", () => {
    const skill = {
      id: "melee",
      name: "Mêlée",
      characteristic: "brawn",
      description: "Close combat.",
    } as const;
    const cats = ruleCategories(
      { states: [], qualities: [pierce], skills: [skill] },
      CATALOGS.en,
    );
    expect(Object.keys(cats)).toEqual(["qualities", "skills"]);
    expect(cats["skills"]?.label).toBe("Skills");
    expect(createRuleLookup(cats).get("skills", "melee")?.entry.name).toBe(
      "Mêlée",
    );
  });
});
