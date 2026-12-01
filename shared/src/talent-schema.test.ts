import { describe, expect, it } from "vitest";
import { talentActivationSchema, talentIdSchema } from "./index.ts";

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

  it("accepts the five Genesys activation values and rejects others", () => {
    const valid = [
      "passive",
      "active-action",
      "active-maneuver",
      "active-incidental",
      "active-incidental-out-of-turn",
    ];
    for (const a of valid) expect(talentActivationSchema.parse(a)).toBe(a);
    expect(ok(talentActivationSchema, "active")).toBe(false);
    expect(ok(talentActivationSchema, "Passive")).toBe(false);
  });
});
