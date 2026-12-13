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

  it("matches a query typed without accents", () => {
    expect(matchesNpcQuery({ ...npc, name: "Mage écarlate" }, "ecarlate")).toBe(
      true,
    );
  });

  it("returns false when no searchable field matches", () => {
    expect(matchesNpcQuery(npc, "goblin")).toBe(false);
  });

  it("matches custom rule display text without raw markup syntax", () => {
    const qualities = ["[[qualities:pierce|Pierce 2]]"];
    const marked = { ...npc, weapons: [{ ...npc.weapons[0]!, qualities }] };
    expect(matchesNpcQuery(marked, "pierce 2")).toBe(true);
    expect(matchesNpcQuery(marked, "[[")).toBe(false);
    expect(matchesNpcQuery(marked, "qualities:")).toBe(false);
  });

  it("matches resolved rule names using ruleLookup without brackets", () => {
    const entries = [{ id: "staggered", name: "Chancelant", description: "X" }];
    const rl = createRuleLookup({
      states: { type: "states", label: "States", entries },
    });
    const talents = [{ name: "Hit", description: "[[states:staggered]]" }];
    expect(matchesNpcQuery({ ...npc, talents }, "chancelant", rl)).toBe(true);
    expect(matchesNpcQuery({ ...npc, talents }, "states:", rl)).toBe(false);
  });

  it("matches a cited rule by its name in either language", () => {
    const name = { fr: "Chancelant", en: "Staggered" };
    const entries = [{ id: "staggered", name, description: "X" }];
    const rl = createRuleLookup({
      states: { type: "states", label: "States", entries },
    });
    const talents = [{ name: "Hit", description: "[[states:staggered]]" }];
    expect(matchesNpcQuery({ ...npc, talents }, "chancelant", rl)).toBe(true);
    expect(matchesNpcQuery({ ...npc, talents }, "staggered", rl)).toBe(true);
  });
});
