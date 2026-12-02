import { describe, expect, it } from "vitest";
import {
  DEFAULT_TALENT_FILTERS,
  hasActiveTalentFilters,
  type TalentFilters,
} from "./talentFilter";

const f = (o: Partial<TalentFilters> = {}): TalentFilters => ({
  ...DEFAULT_TALENT_FILTERS,
  ...o,
});

describe("talentFilter", () => {
  it("detects active filters and ignores whitespace-only queries", () => {
    expect(hasActiveTalentFilters(f())).toBe(false);
    expect(hasActiveTalentFilters(f({ query: "   " }))).toBe(false);
    expect(hasActiveTalentFilters(f({ query: "grit" }))).toBe(true);
    expect(hasActiveTalentFilters(f({ tier: 2 }))).toBe(true);
    expect(hasActiveTalentFilters(f({ activation: "passive" }))).toBe(true);
    expect(hasActiveTalentFilters(f({ ranked: "ranked" }))).toBe(true);
  });
});
