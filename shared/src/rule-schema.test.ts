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

const entry = { id: "pierce", name: "Pierce", description: "Ignore soak." };
const cat = { type: "qualities", label: "Qualities", entries: [entry] };
const emptyApi = { worlds: [], npcs: [], talents: [], warnings: [] };
const ok = (
  s: { safeParse: (v: unknown) => { success: boolean } },
  v: unknown,
) => s.safeParse(v).success;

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
      ..."a:b a|b a[b] a/b a\\b .. -a _a".split(" "),
    ];
    for (const s of bad) {
      expect(ok(ruleIdSchema, s)).toBe(false);
      expect(ok(ruleTypeSchema, s)).toBe(false);
    }
  });
  it("parses a valid rule entry and trims fields", () => {
    const raw = {
      id: " Pierce ",
      name: " Pierce ",
      description: " Ignore soak. ",
    };
    expect(ruleEntrySchema.parse(raw)).toEqual(entry);
  });
  it("rejects blank or missing rule entry fields", () => {
    expect(ok(ruleEntrySchema, { ...entry, name: "   " })).toBe(false);
    expect(ok(ruleEntrySchema, { ...entry, description: "  " })).toBe(false);
    expect(ok(ruleEntrySchema, { id: "pierce" })).toBe(false);
  });
  it("formats default rule labels from rule type slugs", () => {
    expect(formatDefaultRuleLabel("qualities")).toBe("Qualities");
    expect(formatDefaultRuleLabel("combat-states")).toBe("Combat States");
    expect(formatDefaultRuleLabel("combat_states")).toBe("Combat States");
  });
  it("parses rule files with optional trimmed label and rejects blank label", () => {
    const entries = [entry];
    expect(ruleFileSchema.parse({ entries })).toEqual({ entries });
    expect(ruleFileSchema.parse({ label: " Qualities ", entries })).toEqual({
      label: "Qualities",
      entries,
    });
    expect(ok(ruleFileSchema, { label: "  ", entries: [] })).toBe(false);
  });
  it("rejects duplicate rule ids case-insensitively with duplicate entry path", () => {
    const res = ruleFileSchema.safeParse({
      entries: [
        { ...entry, id: "Pierce" },
        { id: "pierce", name: "Pierce 2", description: "Dup." },
      ],
    });
    expect(res.success).toBe(false);
    expect(res.error?.issues[0]?.path).toEqual(["entries", 1, "id"]);
    expect(res.error?.issues[0]?.message).toMatch(/duplicate/i);
  });
  it("validates ruleCategorySchema and sharedRulesSchema records", () => {
    expect(ruleCategorySchema.parse(cat)).toEqual(cat);
    const rules = { qualities: cat };
    expect(sharedRulesSchema.parse(rules)).toEqual(rules);
    expect(ok(sharedRulesSchema, { "bad:type": cat })).toBe(false);
  });
  it("validates a valid /api/data payload with rules", () => {
    const data = {
      ...emptyApi,
      worlds: [{ name: "w", hasScenario: false }],
      rules: { qualities: cat },
    };
    expect(apiDataResponseSchema.parse(data)).toEqual(data);
  });
  it("rejects /api/data payloads with missing or invalid rules", () => {
    expect(ok(apiDataResponseSchema, emptyApi)).toBe(false);
    const rules = { bad: { type: "bad", label: "", entries: [] } };
    expect(ok(apiDataResponseSchema, { ...emptyApi, rules })).toBe(false);
  });
});
