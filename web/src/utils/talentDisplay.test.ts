import type { TalentRecord } from "@dm-display/shared";
import { describe, expect, it } from "vitest";
import {
  ACTIVATION_LABELS,
  resolveTalentLocale,
  sortTalents,
} from "./talentDisplay";

const loc = (name: string) => ({ name, description: `${name} desc` });
const mk = (id: string, tier: number, extra: Partial<TalentRecord>) =>
  ({ id, tier, ...extra }) as TalentRecord;
const both = mk("grit", 1, { fr: loc("Cran"), en: loc("Grit") });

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
    expect(resolveTalentLocale(mk("g", 1, { en: both.en }), "fr")).toEqual({
      lang: "en",
      text: both.en,
      isFallback: true,
      hasBoth: false,
    });
  });

  it("sorts by tier, active-language name, and id without mutating", () => {
    const t2 = mk("t2", 2, { fr: loc("A") });
    const z = mk("b-id", 1, { fr: loc("Zèbre"), en: loc("Alpha") });
    const a = mk("a-id", 1, { fr: loc("Zèbre"), en: loc("Bravo") });
    const input = [t2, z, a];
    const ids = (l: "fr" | "en") => sortTalents(input, l).map((t) => t.id);
    expect(ids("fr")).toEqual(["a-id", "b-id", "t2"]);
    expect(ids("en")).toEqual(["b-id", "a-id", "t2"]);
    expect(input.map((t) => t.id)).toEqual(["t2", "b-id", "a-id"]);
  });

  it("maps every talent activation to its English label", () => {
    expect(ACTIVATION_LABELS).toEqual({
      passive: "Passive",
      "active-action": "Active (Action)",
      "active-maneuver": "Active (Maneuver)",
      "active-incidental": "Active (Incidental)",
      "active-incidental-out-of-turn": "Active (Incidental, Out of Turn)",
    });
  });
});
