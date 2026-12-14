import type { TalentRecord } from "@dm-display/shared";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_TALENT_FILTERS,
  isTalentFiltered,
  matchesTalentFilters,
  type TalentFilters,
} from "./talentFilter";

const f = (o: Partial<TalentFilters> = {}): TalentFilters => ({
  ...DEFAULT_TALENT_FILTERS,
  ...o,
});
const TALENT: TalentRecord = {
  id: "parry",
  tier: 2,
  activation: "active-incidental-out-of-turn",
  ranked: true,
  isCustom: false,
  source: "Core p.73",
  name: { fr: "Parade", en: "Parry" },
  description: {
    fr: "Réduit les dégâts [[q:stun|étourdi]].",
    en: "Reduce melee damage [[q:pierce|armor]].",
  },
};

describe("talentFilter", () => {
  it("detects any filter that differs from its default", () => {
    expect(isTalentFiltered(f())).toBe(false);
    expect(isTalentFiltered(f({ query: "grit" }))).toBe(true);
    expect(isTalentFiltered(f({ query: "   " }))).toBe(false);
    expect(isTalentFiltered(f({ tier: 2 }))).toBe(true);
    expect(isTalentFiltered(f({ activation: "passive" }))).toBe(true);
    expect(isTalentFiltered(f({ ranked: "ranked" }))).toBe(true);
  });

  it("defaults origin to all and treats non-all origin as active", () => {
    expect(DEFAULT_TALENT_FILTERS.origin).toBe("all");
    expect(isTalentFiltered(f({ origin: "all" }))).toBe(false);
    expect(isTalentFiltered(f({ origin: "official" }))).toBe(true);
    expect(isTalentFiltered(f({ origin: "custom" }))).toBe(true);
  });

  it("filters by tier", () => {
    expect(matchesTalentFilters(TALENT, f({ tier: 2 }))).toBe(true);
    expect(matchesTalentFilters(TALENT, f({ tier: 1 }))).toBe(false);
  });

  it("filters by activation", () => {
    expect(
      matchesTalentFilters(
        TALENT,
        f({ activation: "active-incidental-out-of-turn" }),
      ),
    ).toBe(true);
    expect(matchesTalentFilters(TALENT, f({ activation: "passive" }))).toBe(
      false,
    );
  });

  it("filters by ranked status", () => {
    const unranked = { ...TALENT, ranked: false };
    expect(matchesTalentFilters(TALENT, f({ ranked: "ranked" }))).toBe(true);
    expect(matchesTalentFilters(TALENT, f({ ranked: "unranked" }))).toBe(false);
    expect(matchesTalentFilters(unranked, f({ ranked: "unranked" }))).toBe(
      true,
    );
    expect(matchesTalentFilters(unranked, f({ ranked: "ranked" }))).toBe(false);
  });

  it("filters by origin", () => {
    const custom = { ...TALENT, isCustom: true };
    expect(matchesTalentFilters(TALENT, f({ origin: "all" }))).toBe(true);
    expect(matchesTalentFilters(custom, f({ origin: "all" }))).toBe(true);
    expect(matchesTalentFilters(TALENT, f({ origin: "official" }))).toBe(true);
    expect(matchesTalentFilters(custom, f({ origin: "official" }))).toBe(false);
    expect(matchesTalentFilters(custom, f({ origin: "custom" }))).toBe(true);
    expect(matchesTalentFilters(TALENT, f({ origin: "custom" }))).toBe(false);
  });

  it("matches case-insensitive query across FR and EN name and description", () => {
    for (const q of ["PARADE", "parry", "dégâts", "MELEE"]) {
      expect(matchesTalentFilters(TALENT, f({ query: q }))).toBe(true);
    }
    expect(matchesTalentFilters(TALENT, f({ query: "nomatch" }))).toBe(false);
  });

  it("does not search the source, Origine covers it", () => {
    expect(matchesTalentFilters(TALENT, f({ query: "core p.73" }))).toBe(false);
  });

  it("strips rule markup from descriptions when matching query", () => {
    expect(matchesTalentFilters(TALENT, f({ query: "étourdi" }))).toBe(true);
    expect(matchesTalentFilters(TALENT, f({ query: "damage armor" }))).toBe(
      true,
    );
    expect(matchesTalentFilters(TALENT, f({ query: "[[q:" }))).toBe(false);
  });

  it("matches a query typed without accents", () => {
    expect(matchesTalentFilters(TALENT, f({ query: "degats" }))).toBe(true);
  });
});
