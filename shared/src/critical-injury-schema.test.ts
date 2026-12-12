import { describe, expect, it } from "vitest";
import { criticalInjuryTableSchema } from "./index.ts";

const row = (min: number, max?: number) => ({
  min,
  ...(max === undefined ? {} : { max }),
  name: `Row ${min}`,
  description: "Effect.",
  severity: "easy",
});

describe("critical injury table schema", () => {
  it("parses contiguous rows from 1, with plain or translated text", () => {
    const raw = {
      entries: [
        {
          min: 1,
          max: 5,
          name: { fr: "Égratignure", en: "Minor Nick" },
          description: " The target suffers 1 strain. ",
          severity: "easy",
        },
        { min: 6, name: "Mort", description: "Dead.", severity: "daunting" },
      ],
    };
    expect(criticalInjuryTableSchema.parse(raw).entries).toEqual([
      { ...raw.entries[0], description: "The target suffers 1 strain." },
      raw.entries[1],
    ]);
  });
  it("rejects empty translated text and an unknown severity", () => {
    const bad = [
      { ...row(1, 5), name: {} },
      { ...row(1, 5), severity: "x" },
    ];
    for (const r of bad)
      expect(
        criticalInjuryTableSchema.safeParse({ entries: [r] }).success,
      ).toBe(false);
  });
});

const issuesOf = (entries: unknown[]) => {
  const r = criticalInjuryTableSchema.safeParse({ entries });
  return r.success
    ? []
    : r.error.issues.map((i) => ({
        path: i.path,
        params: i.code === "custom" ? i.params : undefined,
      }));
};
const rangeIssue = (i: number, expected: number) => ({
  path: ["entries", i, "min"],
  params: { code: "criticalInjuryRangeGap", expected },
});

describe("critical injury table ranges", () => {
  it("rejects a table that does not start at 1", () => {
    expect(issuesOf([row(2, 5)])).toEqual([rangeIssue(0, 1)]);
  });
  it("rejects gaps and overlaps between rows", () => {
    expect(issuesOf([row(1, 5), row(7, 10)])).toEqual([rangeIssue(1, 6)]);
    expect(issuesOf([row(1, 5), row(5, 10)])).toEqual([rangeIssue(1, 6)]);
  });
  it("lets only the last row omit max", () => {
    expect(issuesOf([row(1), row(2, 5)])).toEqual([
      {
        path: ["entries", 0, "max"],
        params: { code: "criticalInjuryOpenRange" },
      },
    ]);
  });
  it("lets only the last open-ended row omit severity", () => {
    const { severity: _, ...unrated } = row(1, 5);
    const { severity: __, ...death } = row(6);
    expect(issuesOf([row(1, 5), death])).toEqual([]);
    expect(issuesOf([unrated, row(6)])).toEqual([
      {
        path: ["entries", 0, "severity"],
        params: { code: "criticalInjurySeverityMissing" },
      },
    ]);
    expect(issuesOf([unrated])).toEqual([
      {
        path: ["entries", 0, "severity"],
        params: { code: "criticalInjurySeverityMissing" },
      },
    ]);
  });
  it("rejects a row whose max is below its min", () => {
    expect(issuesOf([row(1, 5), row(6, 4)])).toEqual([
      {
        path: ["entries", 1, "max"],
        params: { code: "criticalInjuryRangeOrder" },
      },
    ]);
  });
});
