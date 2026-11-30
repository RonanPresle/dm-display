import { describe, expect, it } from "vitest";
import { ruleEntrySchema, ruleIdSchema, ruleTypeSchema } from "./index.ts";

describe("rule schemas", () => {
  it("trims and normalizes valid rule ids and types to lowercase", () => {
    expect(ruleIdSchema.parse("  Pierce_1-A  ")).toBe("pierce_1-a");
    expect(ruleTypeSchema.parse("  Combat-States  ")).toBe("combat-states");
  });

  it("rejects empty, spaced, punctuated, or unsafe slugs", () => {
    const bad = [
      "",
      "   ",
      "a b",
      "a:b",
      "a|b",
      "a[b]",
      "a/b",
      "a\\b",
      "..",
      "-a",
      "_a",
    ];
    for (const s of bad) {
      expect(ruleIdSchema.safeParse(s).success).toBe(false);
      expect(ruleTypeSchema.safeParse(s).success).toBe(false);
    }
  });

  it("parses a valid rule entry and trims fields", () => {
    expect(
      ruleEntrySchema.parse({
        id: " Pierce ",
        name: " Pierce ",
        description: " Ignore soak. ",
      }),
    ).toEqual({ id: "pierce", name: "Pierce", description: "Ignore soak." });
  });
});
