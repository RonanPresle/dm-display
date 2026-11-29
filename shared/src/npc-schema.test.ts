import { describe, expect, it } from "vitest";
import { npcSchema } from "./index.ts";

const minionFixture = {
  name: "City Guard",
  type: "minion",
  characteristics: {
    brawn: 2,
    agility: 2,
    intellect: 2,
    cunning: 2,
    willpower: 2,
    presence: 1,
  },
  soak: 3,
  woundThreshold: 5,
  defense: { melee: 0, ranged: 0 },
};

describe("npcSchema", () => {
  it("parses a valid minion with default empty arrays", () => {
    const result = npcSchema.safeParse(minionFixture);

    expect(result.success).toBe(true);
    expect(result.data).toEqual({
      ...minionFixture,
      skills: [],
      talents: [],
      abilities: [],
      weapons: [],
      equipment: [],
    });
  });

  it("parses a valid rival with skills, talents, abilities, and equipment", () => {
    const rival = {
      ...minionFixture,
      name: "Watch Captain",
      type: "rival",
      woundThreshold: 12,
      skills: [{ name: "Melee", rank: 2 }, { name: "Vigilance" }],
      talents: [{ name: "Adversary 1", description: "Upgrade attacks once." }],
      abilities: [{ name: "Tactical", description: "Ally gains boost die." }],
      equipment: ["Chainmail", "Lantern"],
    };

    const result = npcSchema.safeParse(rival);

    expect(result.success).toBe(true);
    expect(result.data).toEqual({ ...rival, weapons: [] });
  });

  it("parses a valid nemesis with weapons, strain, portrait, and notes", () => {
    const nemesis = {
      ...minionFixture,
      name: "Dark Inquisitor",
      type: "nemesis",
      strainThreshold: 14,
      weapons: [
        { name: "Runeblade", skill: "Melee", damage: 7, critical: 2, range: "Engaged" },
      ],
      portrait: "inquisitor.png",
      notes: "Flees when below 4 wounds.",
    };

    const result = npcSchema.safeParse(nemesis);

    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({
      strainThreshold: 14,
      portrait: "inquisitor.png",
      notes: "Flees when below 4 wounds.",
      weapons: [
        {
          name: "Runeblade",
          skill: "Melee",
          damage: 7,
          critical: 2,
          range: "Engaged",
          qualities: [],
        },
      ],
    });
  });

  it("rejects missing required fields with structured Zod issues", () => {
    const result = npcSchema.safeParse({});

    expect(result.success).toBe(false);
    expect(result.error?.issues.map((i) => i.path[0])).toEqual([
      "name",
      "type",
      "characteristics",
      "soak",
      "woundThreshold",
      "defense",
    ]);
  });

  it("rejects an invalid adversary type", () => {
    expect(
      npcSchema.safeParse({ ...minionFixture, type: "boss" }).success,
    ).toBe(false);
  });

  it("trims names and rejects blank strings", () => {
    expect(npcSchema.parse({ ...minionFixture, name: " Guard " }).name).toBe(
      "Guard",
    );
    expect(npcSchema.safeParse({ ...minionFixture, name: "   " }).success).toBe(
      false,
    );
  });

  it("rejects out-of-range or non-integer characteristics", () => {
    for (const brawn of [0, 7, 2.5]) {
      const characteristics = { ...minionFixture.characteristics, brawn };
      expect(
        npcSchema.safeParse({ ...minionFixture, characteristics }).success,
      ).toBe(false);
    }
  });

  it("rejects out-of-bounds or non-integer combat stats", () => {
    const cases = [
      { soak: -1 },
      { soak: 1.5 },
      { woundThreshold: 0 },
      { strainThreshold: 0 },
      { defense: { melee: -1, ranged: 0 } },
      { skills: [{ name: "Melee", rank: 0 }] },
      {
        weapons: [{ name: "Club", skill: "Melee", damage: -1, range: "Engaged" }],
      },
      {
        weapons: [
          { name: "Club", skill: "Melee", damage: 3, critical: 0, range: "Engaged" },
        ],
      },
    ];

    for (const patch of cases) {
      expect(npcSchema.safeParse({ ...minionFixture, ...patch }).success).toBe(
        false,
      );
    }
  });

  it("rejects unsafe or blank portrait filenames", () => {
    for (const portrait of ["", "  ", "../a.png", "a/b.png", "a\\b.png", "a\0b.png"]) {
      expect(npcSchema.safeParse({ ...minionFixture, portrait }).success).toBe(
        false,
      );
    }
  });
});
