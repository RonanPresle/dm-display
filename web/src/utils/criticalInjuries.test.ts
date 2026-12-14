import type { CriticalInjury } from "@dm-display/shared";
import { describe, expect, it } from "vitest";
import { critForTotal, parseCritTotal } from "./criticalInjuries";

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
