import type { CriticalInjury } from "@dm-display/shared";
import { describe, expect, it } from "vitest";
import { highlightedCrit, rangeLabel, searchCritRows } from "./critTable";

const TABLE: CriticalInjury[] = [
  {
    min: 1,
    max: 5,
    name: { fr: "Égratignure", en: "Minor Nick" },
    description: "1 strain",
    severity: "easy",
  },
  {
    min: 6,
    max: 150,
    name: "Bleeding",
    description: "[[states:staggered|Staggered]] until healed",
    severity: "hard",
  },
  { min: 151, name: "Dead", description: "Dies" },
];

describe("rangeLabel", () => {
  it("pads closed ranges, shows the open last row as N+", () => {
    expect(rangeLabel(TABLE[0]!)).toBe("01–05");
    expect(rangeLabel(TABLE[1]!)).toBe("06–150");
    expect(rangeLabel(TABLE[2]!)).toBe("151+");
  });
});

describe("highlightedCrit", () => {
  it("adds 10 per critical already suffered to the roll", () => {
    expect(highlightedCrit(TABLE, 3, 0)).toBe(TABLE[0]);
    expect(highlightedCrit(TABLE, 3, 1)).toBe(TABLE[1]);
  });
  it("highlights nothing without a roll", () => {
    expect(highlightedCrit(TABLE, null, 2)).toBeUndefined();
  });
  it("clamps past the last range to the last row", () => {
    expect(highlightedCrit(TABLE, 200, 3)).toBe(TABLE[2]);
  });
});

describe("searchCritRows", () => {
  it("matches name and description in both languages, not roll numbers", () => {
    expect(searchCritRows(TABLE, "minor")).toEqual([TABLE[0]]);
    expect(searchCritRows(TABLE, "egratignure")).toEqual([TABLE[0]]);
    expect(searchCritRows(TABLE, "staggered")).toEqual([TABLE[1]]);
    expect(searchCritRows(TABLE, "151")).toEqual([]);
    expect(searchCritRows(TABLE, "")).toEqual(TABLE);
  });
});
