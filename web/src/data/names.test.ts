import { describe, expect, it } from "vitest";
import {
  BATCH_SIZE,
  generateNames,
  type NameSection,
} from "../utils/nameGenerator";
import { NAME_TYPES } from "./names";

const SECTIONS: Record<string, NameSection> = NAME_TYPES;

function lists(section: NameSection): readonly (readonly string[])[] {
  switch (section.kind) {
    case "single":
      return [section.names];
    case "person":
      return [section.first.F, section.first.M, section.last];
    case "deity":
      return [
        section.first.F,
        section.first.M,
        section.epithets.map((e) => e.fr),
        section.epithets.map((e) => e.en),
      ];
    case "robot":
      return [section.series, section.nicknames];
    case "syllable":
      return [
        section.prefixes,
        section.middles,
        section.endings.F,
        section.endings.M,
        section.tails,
        section.blocklist,
      ];
  }
}

function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

describe("name data", () => {
  it.each([
    ["human", 150, 150],
    ["dwarf", 40, 40],
  ])(
    "%s has at least %i first names per gender and %i last names",
    (id, firstMin, lastMin) => {
      const section = SECTIONS[id];
      expect(section?.kind).toBe("person");
      if (section?.kind !== "person") return;
      expect(section.first.F.length).toBeGreaterThanOrEqual(firstMin);
      expect(section.first.M.length).toBeGreaterThanOrEqual(firstMin);
      expect(section.last.length).toBeGreaterThanOrEqual(lastMin);
    },
  );

  it("pet has at least 60 names", () => {
    const section = SECTIONS["pet"];
    expect(section?.kind).toBe("single");
    if (section?.kind !== "single") return;
    expect(section.names.length).toBeGreaterThanOrEqual(60);
  });

  it("has no repeated name inside a list", () => {
    for (const section of Object.values(SECTIONS)) {
      for (const list of lists(section))
        expect(new Set(list).size).toBe(list.length);
    }
  });

  it("gives ten distinct names for every type and gender choice", () => {
    for (const section of Object.values(SECTIONS)) {
      for (const choice of ["all", "F", "M"] as const) {
        const names = generateNames(section, choice, seeded(11));
        for (const language of ["fr", "en"] as const) {
          expect(new Set(names.map((n) => n.text[language])).size).toBe(
            BATCH_SIZE,
          );
        }
      }
    }
  });
});
