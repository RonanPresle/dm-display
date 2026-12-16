import type { SharedRules } from "@dm-display/shared";
import { describe, expect, it } from "vitest";
import { listRules, matchesRule } from "./ruleSearch";

const RULES: SharedRules = {
  states: {
    type: "states",
    label: "États",
    entries: [
      {
        id: "staggered",
        name: { fr: "Chancelant", en: "Staggered" },
        description: "Perd son action.",
      },
    ],
  },
  qualities: {
    type: "qualities",
    label: "Qualités",
    entries: [
      { id: "force", name: "Force", description: "F" },
      {
        id: "crush",
        name: { fr: "Écrasement", en: "Crush" },
        description: "E",
      },
      {
        id: "dagger",
        name: { fr: "Dague", en: "Dagger" },
        description: "[[q:pierce|Perforant]]",
      },
    ],
  },
};

const names = (language: "fr" | "en") =>
  listRules(RULES, language).rules.map((r) => r.name.text);

describe("listRules", () => {
  it("keeps categories in chip order, then orders rules by name in the screen Language", () => {
    expect(listRules(RULES, "fr").categories.map((c) => c.type)).toEqual([
      "states",
      "qualities",
    ]);
    expect(names("fr")).toEqual(["Chancelant", "Dague", "Écrasement", "Force"]);
    expect(names("en")).toEqual(["Staggered", "Crush", "Dagger", "Force"]);
  });

  it("keeps the type and category label on each rule", () => {
    const [first] = listRules(RULES, "fr").rules;
    expect(first).toMatchObject({
      id: "staggered",
      type: "states",
      typeLabel: "États",
    });
  });
});

describe("matchesRule", () => {
  const rule = (id: string, language: "fr" | "en") => {
    const found = listRules(RULES, language).rules.find((r) => r.id === id);
    if (!found) throw new Error(id);
    return found;
  };

  it("finds a rule by its name in the other Language", () => {
    expect(matchesRule(rule("staggered", "fr"), "states", "staggered")).toBe(
      true,
    );
    expect(matchesRule(rule("staggered", "en"), "states", "chancelant")).toBe(
      true,
    );
    expect(matchesRule(rule("staggered", "fr"), "states", "crush")).toBe(false);
  });

  it("matches descriptions as shown, without accents", () => {
    expect(matchesRule(rule("dagger", "en"), "qualities", "perforant")).toBe(
      true,
    );
    expect(matchesRule(rule("crush", "fr"), "qualities", "ecrasement")).toBe(
      true,
    );
  });

  it("keeps only the selected type", () => {
    expect(matchesRule(rule("crush", "fr"), "qualities", "")).toBe(true);
    expect(matchesRule(rule("crush", "fr"), "states", "")).toBe(false);
  });
});
