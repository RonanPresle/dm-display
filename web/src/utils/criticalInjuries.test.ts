import type { CriticalInjury } from "@dm-display/shared";
import { describe, expect, it } from "vitest";
import {
  critForTotal,
  critRollTotal,
  highlightedCrit,
  parseCritTotal,
  rangeLabel,
  searchCritRows,
} from "./criticalInjuries";

const row = (min: number, max: number | undefined, name: string) => ({
  min,
  max,
  name,
  description: `${name} text`,
});
const TABLE: CriticalInjury[] = [
  row(1, 5, "Nick"),
  row(6, 10, "Slowed"),
  row(11, undefined, "Dead"),
];
const CLOSED: CriticalInjury[] = [row(1, 5, "Nick"), row(6, 10, "Slowed")];

describe("critForTotal", () => {
  it("picks the row whose range holds the total", () => {
    expect(critForTotal(TABLE, 5)?.name).toBe("Nick");
    expect(critForTotal(TABLE, 6)?.name).toBe("Slowed");
    expect(critForTotal(TABLE, 11)?.name).toBe("Dead");
  });

  it("uses the last row for a total past the last range", () => {
    expect(critForTotal(CLOSED, 99)?.name).toBe("Slowed");
    expect(critForTotal(TABLE, 400)?.name).toBe("Dead");
  });

  it("finds nothing on an empty table", () => {
    expect(critForTotal([], 12)).toBeUndefined();
  });
});

describe("parseCritTotal", () => {
  it("accepts a positive whole number", () => {
    expect(parseCritTotal(" 42 ")).toBe(42);
  });

  it.each(["", "abc", "0", "-3", "4.5"])("rejects %j", (input) => {
    expect(parseCritTotal(input)).toBeNull();
  });
});

const ROWS: CriticalInjury[] = [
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
    expect(rangeLabel(ROWS[0]!)).toBe("01–05");
    expect(rangeLabel(ROWS[1]!)).toBe("06–150");
    expect(rangeLabel(ROWS[2]!)).toBe("151+");
  });
});

describe("highlightedCrit", () => {
  it("adds 10 per critical already suffered to the roll", () => {
    expect(highlightedCrit(ROWS, 3, 0)).toBe(ROWS[0]);
    expect(highlightedCrit(ROWS, 3, 1)).toBe(ROWS[1]);
  });
  it("highlights nothing without a roll", () => {
    expect(highlightedCrit(ROWS, null, 2)).toBeUndefined();
  });
  it("clamps past the last range to the last row", () => {
    expect(highlightedCrit(ROWS, 200, 3)).toBe(ROWS[2]);
  });
});

describe("searchCritRows", () => {
  it("matches name and description in both languages, not roll numbers", () => {
    expect(searchCritRows(ROWS, "minor")).toEqual([ROWS[0]]);
    expect(searchCritRows(ROWS, "egratignure")).toEqual([ROWS[0]]);
    expect(searchCritRows(ROWS, "staggered")).toEqual([ROWS[1]]);
    expect(searchCritRows(ROWS, "151")).toEqual([]);
    expect(searchCritRows(ROWS, "")).toEqual(ROWS);
  });
});

describe("critRollTotal", () => {
  it("adds 10 per unhealed Critical injury", () => {
    expect([0, 1, 3].map((n) => critRollTotal(42, n))).toEqual([42, 52, 72]);
  });
});
