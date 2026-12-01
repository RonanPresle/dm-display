import { npcSchema, type Npc } from "@dm-display/shared";
import { describe, expect, it } from "vitest";
import { matchesNpcQuery } from "./npcSearch";
import { createRuleLookup } from "./ruleLookup";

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
  it.each([
    ["empty query", ""],
    ["whitespace query", "   \t "],
    ["name", "  FROST "],
    ["type", "RIV"],
    ["skill name", "arcana"],
    ["talent name", "adversary"],
    ["talent description", "incoming attacks"],
    ["ability name", "ice shroud"],
    ["ability description", "setback"],
    ["weapon name", "runed staff"],
    ["weapon skill", "melee (heavy)"],
    ["weapon quality", "concussive"],
  ])("matches %s case-insensitively", (_, query) => {
    expect(matchesNpcQuery(npc, query)).toBe(true);
  });

  it("returns false when no searchable field matches", () => {
    expect(matchesNpcQuery(npc, "goblin")).toBe(false);
  });

  it("matches custom rule display text without matching raw markup syntax", () => {
    const marked: Npc = {
      ...npc,
      weapons: [{ ...npc.weapons[0]!, qualities: ["[[qualities:pierce|Pierce 2]]"] }],
    };
    expect(matchesNpcQuery(marked, "pierce 2")).toBe(true);
    expect(matchesNpcQuery(marked, "[[")).toBe(false);
    expect(matchesNpcQuery(marked, "qualities:")).toBe(false);
  });

  it("matches resolved rule names using ruleLookup without brackets", () => {
    const lookup = createRuleLookup({
      states: {
        type: "states",
        label: "States",
        entries: [{ id: "staggered", name: "Chancelant", description: "Skip action." }],
      },
    });
    const marked: Npc = {
      ...npc,
      talents: [{ name: "Strike", description: "Inflicts [[states:staggered]]." }],
    };
    expect(matchesNpcQuery(marked, "chancelant", lookup)).toBe(true);
    expect(matchesNpcQuery(marked, "states:", lookup)).toBe(false);
  });
});
