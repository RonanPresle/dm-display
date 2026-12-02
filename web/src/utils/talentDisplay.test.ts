import type { TalentRecord } from "@dm-display/shared";
import { describe, expect, it } from "vitest";
import { resolveTalentLocale } from "./talentDisplay";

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
});
