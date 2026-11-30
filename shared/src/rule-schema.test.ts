import { describe, expect, it } from "vitest";
import {
  apiDataResponseSchema,
  formatDefaultRuleLabel,
  ruleCategorySchema,
  ruleEntrySchema,
  ruleFileSchema,
  ruleIdSchema,
  ruleTypeSchema,
  sharedRulesSchema,
} from "./index.ts";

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

  it("rejects blank or missing rule entry fields", () => {
    const base = { id: "pierce", name: "Pierce", description: "Ignore soak." };
    expect(ruleEntrySchema.safeParse({ ...base, name: "   " }).success).toBe(
      false,
    );
    expect(
      ruleEntrySchema.safeParse({ ...base, description: "  " }).success,
    ).toBe(false);
    expect(ruleEntrySchema.safeParse({ id: "pierce" }).success).toBe(false);
  });

  it("formats default rule labels from rule type slugs", () => {
    expect(formatDefaultRuleLabel("qualities")).toBe("Qualities");
    expect(formatDefaultRuleLabel("combat-states")).toBe("Combat States");
    expect(formatDefaultRuleLabel("combat_states")).toBe("Combat States");
  });

  it("parses rule files with optional trimmed label and rejects blank label", () => {
    const entry = { id: "pierce", name: "Pierce", description: "Ignore soak." };
    expect(ruleFileSchema.parse({ entries: [entry] })).toEqual({
      entries: [entry],
    });
    expect(
      ruleFileSchema.parse({ label: " Qualities ", entries: [entry] }),
    ).toEqual({ label: "Qualities", entries: [entry] });
    expect(ruleFileSchema.safeParse({ label: "  ", entries: [] }).success).toBe(
      false,
    );
  });

  it("rejects duplicate rule ids case-insensitively with duplicate entry path", () => {
    const res = ruleFileSchema.safeParse({
      entries: [
        { id: "Pierce", name: "Pierce", description: "Ignore soak." },
        { id: "pierce", name: "Pierce 2", description: "Dup." },
      ],
    });
    expect(res.success).toBe(false);
    expect(res.error?.issues[0]?.path).toEqual(["entries", 1, "id"]);
    expect(res.error?.issues[0]?.message).toMatch(/duplicate/i);
  });

  it("validates ruleCategorySchema and sharedRulesSchema records", () => {
    const entry = { id: "pierce", name: "Pierce", description: "Ignore soak." };
    const cat = { type: "qualities", label: "Qualities", entries: [entry] };
    expect(ruleCategorySchema.parse(cat)).toEqual(cat);
    expect(sharedRulesSchema.parse({ qualities: cat })).toEqual({
      qualities: cat,
    });
    expect(sharedRulesSchema.safeParse({ "bad:type": cat }).success).toBe(
      false,
    );
  });

  it("validates a valid /api/data payload with rules", () => {
    const data = {
      worlds: [{ name: "w", hasScenario: false }],
      npcs: [],
      rules: {
        qualities: {
          type: "qualities",
          label: "Qualities",
          entries: [{ id: "pierce", name: "Pierce", description: "Ignore." }],
        },
      },
      warnings: [],
    };
    expect(apiDataResponseSchema.parse(data)).toEqual(data);
  });
});
