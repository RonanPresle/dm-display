import type { RuleEntry, SharedRules, TalentRecord } from "@dm-display/shared";
import { describe, expect, it } from "vitest";
import {
  createRuleLookup,
  EMPTY_RULE_LOOKUP,
  withTalentLookup,
} from "./ruleLookup";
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

const adversary: TalentRecord = {
  id: "adversary",
  tier: 3,
  activation: "passive",
  ranked: true,
  isCustom: false,
  fr: { name: "Adversaire", description: "Augmente la difficulté." },
  en: { name: "Adversary", description: "Upgrade difficulty." },
};

describe("withTalentLookup", () => {
  it("exposes getTalent and talentLanguage while delegating regular rule types", () => {
    const base = createRuleLookup(sampleRules);
    const lookup = withTalentLookup(base, createTalentLookup([adversary]));
    expect(lookup.talentLanguage).toBe("fr");
    expect(lookup.getTalent?.("ADVERSARY")).toEqual(adversary);
    expect(lookup.getTalent?.("missing")).toBeUndefined();
    expect(lookup.get("qualities", "pierce")?.entry).toEqual(pierce);
  });

  it("resolves talents via get() case-insensitively in active language with fallback", () => {
    const enOnly: TalentRecord = {
      ...adversary,
      id: "grit",
      fr: undefined,
      en: { name: "Grit", description: "Strain +1." },
    };
    const tl = createTalentLookup([adversary, enOnly]);
    const fr = withTalentLookup(EMPTY_RULE_LOOKUP, tl, "fr");
    const en = withTalentLookup(EMPTY_RULE_LOOKUP, tl, "en");
    expect(fr.get(" Talents ", "ADVERSARY")).toEqual({
      type: "talents",
      typeLabel: "Talent",
      entry: { id: "adversary", ...adversary.fr! },
    });
    expect(en.get("talents", "adversary")?.entry.name).toBe("Adversary");
    expect(fr.get("talents", "grit")?.entry.name).toBe("Grit");
    expect(fr.get("talents", "missing")).toBeUndefined();
  });
});
