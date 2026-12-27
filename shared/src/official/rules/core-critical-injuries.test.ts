import { describe, expect, it } from "vitest";
import { criticalInjuryRangeProblems } from "../../critical-injury-schema.ts";
import { bothTexts } from "../../free-text.ts";
import { extractRuleRefs } from "../../remark-references.ts";
import { OFFICIAL_CONTENT } from "../index.ts";
import { officialCriticalInjurySchema } from "../types.ts";
import { OFFICIAL_CRITICAL_INJURIES } from "./index.ts";

const rows = OFFICIAL_CRITICAL_INJURIES;

describe("OFFICIAL_CRITICAL_INJURIES", () => {
  it("parses every row as an Official Critical Injury, in both Languages", () => {
    const bad = rows.filter(
      (r) => !officialCriticalInjurySchema.safeParse(r).success,
    );
    expect(bad.map((r) => r.min)).toEqual([]);
  });

  it("covers the d100 table from 1, then the open-ended last row", () => {
    expect(criticalInjuryRangeProblems(rows)).toEqual([]);
    expect(rows).toHaveLength(29);
    expect(rows.at(-1)).toMatchObject({ min: 151, name: { en: "Dead" } });
    expect(rows.at(-1)?.max).toBeUndefined();
    expect(rows.at(-1)?.severity).toBeUndefined();
    expect(rows.at(-2)).toMatchObject({ min: 141, max: 150 });
  });

  it("grades severity by the Core bands", () => {
    const sev = (min: number) => rows.find((r) => r.min === min)?.severity;
    expect([1, 41, 91, 126].map(sev)).toEqual([
      "easy",
      "average",
      "hard",
      "daunting",
    ]);
  });

  it("resolves every Reference in both Languages", () => {
    const states = new Set(OFFICIAL_CONTENT.states.map((s) => s.id));
    const refs = rows.flatMap((r) =>
      [r.name, r.description].flatMap((t) =>
        bothTexts(t).flatMap(extractRuleRefs),
      ),
    );
    expect(refs.length).toBeGreaterThan(0);
    const bad = refs.filter((r) => r.type !== "states" || !states.has(r.id));
    expect(bad.map((r) => r.raw)).toEqual([]);
  });

  it("leaves no dice glyph behind", () => {
    const text = JSON.stringify(rows);
    expect(text).not.toMatch(/[\u{E000}-\u{F8FF}\u{F0000}-\u{10FFFF}]/u);
  });
});
