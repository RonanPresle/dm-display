import type { TalentRecord } from "@dm-display/shared";
import { describe, expect, it } from "vitest";
import { resolveTalentLocale, sortTalents } from "./talentDisplay";

const mk = (id: string, tier: number, name: TalentRecord["name"]) =>
  ({ id, tier, name, description: "D" }) as TalentRecord;
const both = {
  name: { fr: "Cran", en: "Grit" },
  description: { fr: "Stress +1.", en: "Strain +1." },
};

describe("talentDisplay", () => {
  it("resolves preferred locale when present", () => {
    expect(resolveTalentLocale(both, "en")).toEqual({
      lang: "en",
      text: { name: "Grit", description: "Strain +1." },
      isFallback: false,
      hasBoth: true,
    });
  });

  it("falls back to the other locale when preferred is missing", () => {
    const enOnly = { name: { en: "Grit" }, description: { en: "Strain +1." } };
    expect(resolveTalentLocale(enOnly, "fr")).toEqual({
      lang: "en",
      text: { name: "Grit", description: "Strain +1." },
      isFallback: true,
      hasBoth: false,
    });
  });

  it("sorts by tier, active-language name, and id without mutating", () => {
    const t2 = mk("t2", 2, "A");
    const z = mk("b-id", 1, { fr: "Zèbre", en: "Alpha" });
    const a = mk("a-id", 1, { fr: "Zèbre", en: "Bravo" });
    const input = [t2, z, a];
    const ids = (l: "fr" | "en") => sortTalents(input, l).map((t) => t.id);
    expect(ids("fr")).toEqual(["a-id", "b-id", "t2"]);
    expect(ids("en")).toEqual(["b-id", "a-id", "t2"]);
    expect(input.map((t) => t.id)).toEqual(["t2", "b-id", "a-id"]);
  });
});
