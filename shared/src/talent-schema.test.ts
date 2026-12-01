import { describe, expect, it } from "vitest";
import { talentIdSchema } from "./index.ts";

const ok = (
  s: { safeParse: (v: unknown) => { success: boolean } },
  v: unknown,
) => s.safeParse(v).success;

describe("talent schemas", () => {
  it("trims and normalizes valid talent ids to lowercase", () => {
    expect(talentIdSchema.parse("  Toughened_1-A  ")).toBe("toughened_1-a");
  });

  it("rejects empty, spaced, punctuated, or unsafe talent id slugs", () => {
    const bad = ["", "   ", "a b", ..."a:b a/b .. -a _a".split(" ")];
    for (const s of bad) expect(ok(talentIdSchema, s)).toBe(false);
  });
});
