import type { Npc, NpcWeapon } from "@dm-display/shared";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { NpcStatDetails } from "./NpcStatDetails";

const BASE_NPC: Npc = {
  name: "Goblin",
  type: "minion",
  characteristics: {
    brawn: 4,
    agility: 3,
    intellect: 2,
    cunning: 5,
    willpower: 3,
    presence: 1,
  },
  soak: 2,
  woundThreshold: 5,
  defense: { melee: 0, ranged: 0 },
  skills: [],
  talents: [],
  abilities: [],
  weapons: [],
  equipment: [],
};

const renderDetails = (overrides: Partial<Npc> = {}) =>
  render(<NpcStatDetails npc={{ ...BASE_NPC, ...overrides }} />);

const regionItems = (name: string) =>
  within(screen.getByRole("region", { name }))
    .getAllByRole("listitem")
    .map((el) => el.textContent);

const weapon = (o: Partial<NpcWeapon> = {}): NpcWeapon => ({
  name: "Club",
  skill: "Melee",
  damage: 4,
  range: "Engaged",
  qualities: [],
  ...o,
});

describe("NpcStatDetails", () => {
  it("renders all six characteristics with their numeric values", () => {
    renderDetails();
    const pairs = within(screen.getByLabelText("Characteristics"))
      .getAllByRole("term")
      .map((dt) => `${dt.textContent}:${dt.nextElementSibling?.textContent}`);
    expect(pairs.join(", ")).toBe(
      "Brawn:4, Agility:3, Intellect:2, Cunning:5, Willpower:3, Presence:1",
    );
  });

  it("renders ranked and rankless skills without undefined or trailing noise", () => {
    renderDetails({
      skills: [{ name: "Melee (Light)", rank: 2 }, { name: "Brawl" }],
    });
    expect(regionItems("Skills")).toEqual(["Melee (Light) 2", "Brawl"]);
  });

  it("renders talents with name and description", () => {
    renderDetails({
      talents: [{ name: "Adversary 1", description: "Upgrade difficulty." }],
    });
    expect(regionItems("Talents")).toEqual([
      "Adversary 1: Upgrade difficulty.",
    ]);
  });

  it("renders abilities with name and description", () => {
    renderDetails({
      abilities: [{ name: "Darkvision", description: "See in dim light." }],
    });
    expect(regionItems("Abilities")).toEqual(["Darkvision: See in dim light."]);
  });

  it("renders weapons with skill, damage, critical, range, and qualities", () => {
    renderDetails({
      weapons: [
        weapon({
          name: "Longsword",
          skill: "Melee (Light)",
          damage: 6,
          critical: 3,
          qualities: ["Defensive 1", "Pierce 2"],
        }),
      ],
    });
    expect(regionItems("Weapons")).toEqual([
      "Longsword · Melee (Light) · Dmg 6 · Crit 3 · Engaged (Defensive 1, Pierce 2)",
    ]);
  });

  it("omits weapon critical and qualities when absent or empty", () => {
    renderDetails({ weapons: [weapon()] });
    expect(regionItems("Weapons")).toEqual(["Club · Melee · Dmg 4 · Engaged"]);
  });

  it("renders equipment items when present", () => {
    renderDetails({ equipment: ["Leather armor", "Torch"] });
    expect(regionItems("Equipment")).toEqual(["Leather armor", "Torch"]);
  });

  it("renders DM notes when non-empty", () => {
    renderDetails({ notes: "  Secretly works for the baron.  " });
    const region = screen.getByRole("region", { name: "DM Notes" });
    expect(region).toHaveTextContent("Secretly works for the baron.");
  });
});
