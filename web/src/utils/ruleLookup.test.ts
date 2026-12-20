import type { RuleEntry, TalentRecord } from "@dm-display/shared";
import { describe, expect, it } from "vitest";
import {
  createRuleLookup,
  ruleCategories,
  EMPTY_RULE_LOOKUP,
} from "./ruleLookup";
import { CATALOGS } from "../i18n/catalog";

const pierce: RuleEntry = {
  id: "pierce",
  name: "Pierce",
  description: "Ignores points of soak equal to rating.",
};

const melee = {
  id: "melee",
  name: "Mêlée",
  characteristic: "brawn",
  description: "Close combat.",
} as const;

const adversary: TalentRecord = {
  id: "adversary",
  tier: 3,
  activation: "passive",
  ranked: true,
  isCustom: false,
  name: { fr: "Adversaire", en: "Adversary" },
  description: "Augmente la difficulté.",
};

const LOOKUP = createRuleLookup({
  states: [],
  qualities: [pierce],
  skills: [melee],
  talents: [adversary],
});

describe("createRuleLookup", () => {
  it("reads a Rule, a Skill and a talent through the resolver", () => {
    expect(LOOKUP.get("qualities", "pierce")).toEqual({
      type: "qualities",
      entry: pierce,
    });
    expect(LOOKUP.get("skills", "melee")?.entry.name).toBe("Mêlée");
    expect(LOOKUP.getSkill("melee")).toEqual(melee);
    expect(LOOKUP.getTalent("ADVERSARY")).toEqual(adversary);
  });

  it("finds nothing for an unknown id or type, nor in EMPTY_RULE_LOOKUP", () => {
    expect(LOOKUP.get("qualities", "accurate")).toBeUndefined();
    expect(LOOKUP.get("talents", "adversary")).toBeUndefined();
    expect(LOOKUP.getTalent("missing")).toBeUndefined();
    expect(LOOKUP.getSkill("pierce")).toBeUndefined();
    expect(EMPTY_RULE_LOOKUP.get("qualities", "pierce")).toBeUndefined();
  });
});

describe("ruleCategories", () => {
  it("lists Skills as a Rule kind after states and qualities, dropping empty kinds", () => {
    const cats = ruleCategories(
      { states: [], qualities: [pierce], skills: [melee] },
      CATALOGS.en,
    );
    expect(Object.keys(cats)).toEqual(["qualities", "skills"]);
    expect(cats["skills"]?.label).toBe("Skills");
    expect(cats["skills"]?.entries[0]?.name).toBe("Mêlée");
  });
});
