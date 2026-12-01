import { describe, expect, it } from "vitest";
import { talentIdSchema } from "./index.ts";

describe("talent schemas", () => {
  it("trims and normalizes valid talent ids to lowercase", () => {
    expect(talentIdSchema.parse("  Toughened_1-A  ")).toBe("toughened_1-a");
  });
});
