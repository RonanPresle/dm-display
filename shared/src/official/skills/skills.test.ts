import { describe, expect, it } from "vitest";
import { officialSkillSchema } from "../types.ts";
import { OFFICIAL_SKILLS } from "./index.ts";

describe("OFFICIAL_SKILLS", () => {
  it("parses as Official Skills", () => {
    const bad = OFFICIAL_SKILLS.filter(
      (s) => !officialSkillSchema.safeParse(s).success,
    );
    expect(bad.map((s) => s.id)).toEqual([]);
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
    expect(OFFICIAL_SKILLS).toHaveLength(45);
  });
});
