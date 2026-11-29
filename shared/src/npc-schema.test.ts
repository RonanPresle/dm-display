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
});
