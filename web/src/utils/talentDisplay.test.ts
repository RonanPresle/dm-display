import type { TalentRecord } from "@dm-display/shared";
import { describe, expect, it } from "vitest";
import { resolveTalentLocale, sortTalents } from "./talentDisplay";

const mk = (id: string, tier: number, extra: Partial<TalentRecord> = {}) =>
  ({
    id,
    tier,
    activation: "passive",
    ranked: false,
    isCustom: false,
    ...extra,
  }) as TalentRecord;

const both = mk("grit", 1, {
  fr: { name: "Cran", description: "Desc FR" },
  en: { name: "Grit", description: "Desc EN" },
});

describe("talentDisplay", () => {
  it("resolves preferred locale when present", () => {
    expect(resolveTalentLocale(both, "fr")).toEqual({
      lang: "fr",
      text: both.fr,
      isFallback: false,
      hasBoth: true,
    });
  });

  it("falls back to the other locale when preferred is missing", () => {
    const enOnly = mk("grit", 1, { en: both.en });
    expect(resolveTalentLocale(enOnly, "fr")).toEqual({
      lang: "en",
      text: both.en,
      isFallback: true,
      hasBoth: false,
    });
  });

  it("sorts by tier ascending, active-language name, then id without mutating", () => {
    const t2 = mk("t2", 2, { fr: { name: "A", description: "d" } });
    const z = mk("b-id", 1, {
      fr: { name: "Zèbre", description: "d" },
      en: { name: "Alpha", description: "d" },
    });
    const a = mk("a-id", 1, {
      fr: { name: "Zèbre", description: "d" },
      en: { name: "Bravo", description: "d" },
    });
    const input = [t2, z, a];
    expect(sortTalents(input, "fr").map((t) => t.id)).toEqual([
      "a-id",
      "b-id",
      "t2",
    ]);
    expect(sortTalents(input, "en").map((t) => t.id)).toEqual([
      "b-id",
      "a-id",
      "t2",
    ]);
    expect(input.map((t) => t.id)).toEqual(["t2", "b-id", "a-id"]);
  });
});
