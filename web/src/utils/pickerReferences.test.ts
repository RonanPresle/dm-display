import { describe, expect, it } from "vitest";
import { ruleLookupOf } from "../test/ruleLookup";
import { ruleReferences } from "./pickerReferences";

const { sources } = ruleLookupOf({
  states: [
    {
      id: "staggered",
      name: { fr: "Chancelant", en: "Staggered" },
      description: "Perd **sa** manœuvre_libre.",
    },
  ],
  talents: [
    {
      id: "grit",
      tier: 1,
      activation: "passive",
      ranked: false,
      isCustom: true,
      name: "Cran",
      description: "Ignore _l’état_ [[states:staggered]].",
    },
  ],
});

describe("ruleReferences", () => {
  it("names entries in the field's Language, the other one beside", () => {
    expect(ruleReferences(sources, "en")).toMatchObject([
      { type: "states", name: "Staggered", otherName: "Chancelant" },
      // French only: shown as is, with no other name.
      { type: "talents", name: "Cran", otherName: "" },
    ]);
  });

  it("describes each in plain text", () => {
    expect(ruleReferences(sources, "fr").map((r) => r.description)).toEqual([
      "Perd sa manœuvre_libre.",
      "Ignore l’état Chancelant.",
    ]);
  });
});
