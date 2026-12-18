import { describe, expect, it } from "vitest";
import { officialSkillSchema } from "../types.ts";
import { OFFICIAL_SKILLS } from "./index.ts";

describe("OFFICIAL_SKILLS", () => {
  it("parses as Official Skills", () => {
    for (const s of OFFICIAL_SKILLS)
      expect(officialSkillSchema.safeParse(s).success, s.id).toBe(true);
  });

  it("holds the Core general and combat Skills", () => {
    const got = OFFICIAL_SKILLS.map((s) => s.id);
    for (const id of [
      "athletics",
      "vigilance",
      "melee-light",
      "gunnery",
      "cool",
    ])
      expect(got).toContain(id);
    expect(OFFICIAL_SKILLS).toHaveLength(28);
  });
});
