import { npcSchema, type Npc } from "@dm-display/shared";
import { describe, expect, it } from "vitest";
import { matchesNpcQuery } from "./npcSearch";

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
  skills: [{ name: "Arcana", rank: 3 }],
  talents: [{ name: "Adversary", description: "Upgrade incoming attacks." }],
  abilities: [{ name: "Ice Shroud", description: "Attackers suffer setback." }],
  weapons: [
    {
      name: "Runed Staff",
      skill: "Melee (Heavy)",
      damage: 6,
      range: "Engaged",
      qualities: ["Disorient 2", "Concussive 1"],
    },
  ],
});

describe("matchesNpcQuery", () => {
  it("returns true for empty or whitespace-only queries", () => {
    expect(matchesNpcQuery(npc, "")).toBe(true);
    expect(matchesNpcQuery(npc, "   \t ")).toBe(true);
  });

  it("matches NPC name case-insensitively and rejects non-matching queries", () => {
    expect(matchesNpcQuery(npc, "  FROST ")).toBe(true);
    expect(matchesNpcQuery(npc, "goblin")).toBe(false);
  });

  it("matches adversary type case-insensitively", () => {
    expect(matchesNpcQuery(npc, "RIV")).toBe(true);
  });

  it("matches skills by name", () => {
    expect(matchesNpcQuery(npc, "arcana")).toBe(true);
  });

  it("matches talents by name or description", () => {
    expect(matchesNpcQuery(npc, "adversary")).toBe(true);
    expect(matchesNpcQuery(npc, "incoming attacks")).toBe(true);
  });

  it("matches abilities by name or description", () => {
    expect(matchesNpcQuery(npc, "ice shroud")).toBe(true);
    expect(matchesNpcQuery(npc, "setback")).toBe(true);
  });

  it("matches weapons by name, skill, or qualities", () => {
    expect(matchesNpcQuery(npc, "runed staff")).toBe(true);
    expect(matchesNpcQuery(npc, "melee (heavy)")).toBe(true);
    expect(matchesNpcQuery(npc, "concussive")).toBe(true);
  });
});
