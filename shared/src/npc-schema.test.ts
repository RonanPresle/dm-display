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
});
