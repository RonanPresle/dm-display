import { npcSchema, type Npc } from "@dm-display/shared";
import { describe, expect, it } from "vitest";
import { matchesNpcQuery } from "./npcSearch";
import {
  EMPTY_RULE_LOOKUP,
  createRuleLookup,
  withSkills,
  withTalentLookup,
} from "./ruleLookup";
import { createTalentLookup } from "./talentLookup";

const npc: Npc = npcSchema.parse({
  name: "Frost Mage",
  type: "rival",
  characteristics: {
    brawn: 2,
    agility: 3,
    intellect: 4,
    cunning: 3,
    willpower: 4,
    presence: 2,
  },
  soak: 3,
  woundThreshold: 12,
  defense: { melee: 1, ranged: 1 },
  skills: [{ id: "arcana", rank: 3 }],
  talents: [{ id: "adversary", rank: 1 }],
  abilities: [{ name: "Ice Shroud", description: "Attackers suffer setback." }],
  weapons: [
    {
      name: "Runed Staff",
      skill: "melee-heavy",
      damage: 6,
      range: "engaged",
      qualities: [{ id: "disorient", rating: 2 }, { id: "concussive" }],
    },
  ],
});

const LOOKUP = withTalentLookup(
  withSkills(
    createRuleLookup({
      qualities: {
        type: "qualities",
        label: "Qualities",
        entries: [
          { id: "disorient", name: "Désorienter", description: "X" },
          { id: "concussive", name: "Percutant", description: "X" },
        ],
      },
    }),
    [
      {
        id: "arcana",
        name: "Arcanes",
        characteristic: "intellect",
        description: "Magie.",
      },
      {
        id: "melee-heavy",
        name: { fr: "Mêlée (Lourd)", en: "Melee (Heavy)" },
        characteristic: "brawn",
        description: "Armes lourdes.",
      },
    ],
  ),
  createTalentLookup([
    {
      id: "adversary",
      tier: 3,
      activation: "passive",
      ranked: true,
      isCustom: false,
      name: "Adversaire",
      description: "Améliore les attaques entrantes.",
    },
  ]),
);

describe("matchesNpcQuery", () => {
  it.each([
    ["empty query", ""],
    ["whitespace query", "   \t "],
    ["name", "  FROST "],
    ["type label in French", "RIVAL"],
    ["skill name", "arcanes"],
    ["talent name", "adversaire"],
    ["ability name", "ice shroud"],
    ["weapon name", "runed staff"],
  ])("matches %s case-insensitively", (_, query) => {
    expect(matchesNpcQuery(npc, query, LOOKUP)).toBe(true);
  });

  it.each([
    ["talent description", "attaques entrantes"],
    ["ability description", "setback"],
    ["weapon skill", "melee (heavy)"],
    ["weapon quality", "percutant"],
  ])("does not match the %s", (_, query) => {
    expect(matchesNpcQuery(npc, query, LOOKUP)).toBe(false);
  });

  it("matches the type label in both Languages, ignoring accents", () => {
    const nemesis = { ...npc, type: "nemesis" } as const;
    expect(matchesNpcQuery(nemesis, "nemesis", EMPTY_RULE_LOOKUP)).toBe(true);
    expect(matchesNpcQuery(nemesis, "Némésis", EMPTY_RULE_LOOKUP)).toBe(true);
    expect(matchesNpcQuery(nemesis, "minion", EMPTY_RULE_LOOKUP)).toBe(false);
    const minion = { ...npc, type: "minion" } as const;
    expect(matchesNpcQuery(minion, "sbire", EMPTY_RULE_LOOKUP)).toBe(true);
  });

  it("matches a talent note", () => {
    const talents = [{ id: "adversary", rank: 1, note: "Only vs undead" }];
    expect(matchesNpcQuery({ ...npc, talents }, "undead", LOOKUP)).toBe(true);
  });

  it("matches an unknown skill id by its raw id", () => {
    expect(matchesNpcQuery(npc, "arcana", EMPTY_RULE_LOOKUP)).toBe(true);
  });

  it("matches a query typed without accents", () => {
    expect(
      matchesNpcQuery(
        { ...npc, name: "Mage écarlate" },
        "ecarlate",
        EMPTY_RULE_LOOKUP,
      ),
    ).toBe(true);
  });

  it("returns false when no searchable field matches", () => {
    expect(matchesNpcQuery(npc, "goblin", EMPTY_RULE_LOOKUP)).toBe(false);
  });

  it("matches resolved rule names using ruleLookup without brackets", () => {
    const entries = [{ id: "staggered", name: "Chancelant", description: "X" }];
    const rl = createRuleLookup({
      states: { type: "states", label: "States", entries },
    });
    const talents = [{ id: "hit", note: "[[states:staggered]]" }];
    expect(matchesNpcQuery({ ...npc, talents }, "chancelant", rl)).toBe(true);
    expect(matchesNpcQuery({ ...npc, talents }, "states:", rl)).toBe(false);
  });

  it("matches a cited rule by its name in either language", () => {
    const name = { fr: "Chancelant", en: "Staggered" };
    const entries = [{ id: "staggered", name, description: "X" }];
    const rl = createRuleLookup({
      states: { type: "states", label: "States", entries },
    });
    const talents = [{ id: "hit", note: "[[states:staggered]]" }];
    expect(matchesNpcQuery({ ...npc, talents }, "chancelant", rl)).toBe(true);
    expect(matchesNpcQuery({ ...npc, talents }, "staggered", rl)).toBe(true);
  });
});
