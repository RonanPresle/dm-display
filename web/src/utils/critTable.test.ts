import type { CriticalInjury } from "@dm-display/shared";
import { describe, expect, it } from "vitest";
import { rangeLabel, searchCritRows } from "./critTable";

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
    expect(rangeLabel(TABLE[0]!, 0)).toBe("01–05");
    expect(rangeLabel(TABLE[1]!, 0)).toBe("06–150");
    expect(rangeLabel(TABLE[2]!, 0)).toBe("151+");
  });
});

describe("rangeLabel with criticals suffered", () => {
  it("shows the d100 roll that lands on the row once 10 per critical is added", () => {
    expect(rangeLabel(TABLE[1]!, 1)).toBe("01–140");
    expect(rangeLabel(TABLE[2]!, 2)).toBe("131+");
  });
  it("shows a dash for a row no roll can reach any more", () => {
    expect(rangeLabel(TABLE[0]!, 1)).toBe("—");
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
