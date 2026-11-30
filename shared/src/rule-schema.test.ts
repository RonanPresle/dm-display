import { describe, expect, it } from "vitest";
import { ruleIdSchema, ruleTypeSchema } from "./index.ts";

describe("rule schemas", () => {
  it("trims and normalizes valid rule ids and types to lowercase", () => {
    expect(ruleIdSchema.parse("  Pierce_1-A  ")).toBe("pierce_1-a");
    expect(ruleTypeSchema.parse("  Combat-States  ")).toBe("combat-states");
  });
});
