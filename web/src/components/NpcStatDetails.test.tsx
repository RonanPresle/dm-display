import type { Npc } from "@dm-display/shared";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { NpcStatDetails } from "./NpcStatDetails";

function makeNpc(overrides: Partial<Npc> = {}): Npc {
  return {
    name: "Goblin",
    type: "minion",
    characteristics: {
      brawn: 2,
      agility: 3,
      intellect: 1,
      cunning: 3,
      willpower: 1,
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
    ...overrides,
  };
}

describe("NpcStatDetails", () => {
  it("renders all six characteristics with their numeric values", () => {
    render(
      <NpcStatDetails
        npc={makeNpc({
          characteristics: {
            brawn: 4,
            agility: 3,
            intellect: 2,
            cunning: 5,
            willpower: 3,
            presence: 1,
          },
        })}
      />,
    );
    const list = screen.getByLabelText("Characteristics");
    const pairs = within(list)
      .getAllByRole("term")
      .map((dt) => `${dt.textContent}:${dt.nextElementSibling?.textContent}`);
    expect(pairs).toEqual([
      "Brawn:4",
      "Agility:3",
      "Intellect:2",
      "Cunning:5",
      "Willpower:3",
      "Presence:1",
    ]);
  });

  it("renders ranked and rankless skills without undefined or trailing noise", () => {
    render(
      <NpcStatDetails
        npc={makeNpc({
          skills: [{ name: "Melee (Light)", rank: 2 }, { name: "Brawl" }],
        })}
      />,
    );
    const items = within(screen.getByRole("region", { name: "Skills" }))
      .getAllByRole("listitem")
      .map((el) => el.textContent);
    expect(items).toEqual(["Melee (Light) 2", "Brawl"]);
  });

  it("renders talents with name and description", () => {
    render(
      <NpcStatDetails
        npc={makeNpc({
          talents: [
            { name: "Adversary 1", description: "Upgrade difficulty once." },
          ],
        })}
      />,
    );
    const items = within(screen.getByRole("region", { name: "Talents" }))
      .getAllByRole("listitem")
      .map((el) => el.textContent);
    expect(items).toEqual(["Adversary 1: Upgrade difficulty once."]);
  });
});
