import { describe, expect, it } from "vitest";
import { collatorFor, matchesSearch } from "./textSearch";

describe("matchesSearch", () => {
  it("matches every text when the query is blank", () => {
    expect(matchesSearch("  \t", [])).toBe(true);
  });

  it("finds a free text by either language, whatever the case", () => {
    const name = { fr: "Parade", en: "Parry" };
    expect(matchesSearch(" PARRY ", [name])).toBe(true);
    expect(matchesSearch("parade", [name])).toBe(true);
    expect(matchesSearch("dodge", [name, undefined])).toBe(false);
  });

  it("ignores accents on both sides", () => {
    expect(matchesSearch("etat", ["État"])).toBe(true);
    expect(matchesSearch("étourdi", ["Etourdi"])).toBe(true);
  });

  it("searches rule markup as the text it displays", () => {
    const text = "Inflige [[q:stun|étourdi]].";
    expect(matchesSearch("inflige étourdi", [text])).toBe(true);
    expect(matchesSearch("q:stun", [text])).toBe(false);
  });
});

describe("collatorFor", () => {
  it("sorts French accented names with their base letter", () => {
    const names = ["Force", "Écrasement", "Dague", "Zèle", "élan"];
    expect(names.toSorted(collatorFor("fr").compare)).toEqual([
      "Dague",
      "Écrasement",
      "élan",
      "Force",
      "Zèle",
    ]);
  });

  it("reuses one collator per Language", () => {
    expect(collatorFor("en")).toBe(collatorFor("en"));
    expect(collatorFor("en").resolvedOptions().locale).toMatch(/^en/);
  });
});
