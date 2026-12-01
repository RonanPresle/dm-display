import { npcSchema, type Npc, type NpcWeapon } from "@dm-display/shared";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createRuleLookup, type RuleLookup } from "../utils/ruleLookup";
import { NpcStatDetails } from "./NpcStatDetails";

const BASE_NPC: Npc = npcSchema.parse({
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
});
const CLUB: NpcWeapon = {
  name: "Club",
  skill: "Melee",
  damage: 4,
  range: "Engaged",
  qualities: [],
};
const LOOKUP = createRuleLookup({
  qualities: {
    type: "qualities",
    label: "Qualities",
    entries: [
      { id: "pierce", name: "Pierce", description: "Ignores soak." },
      { id: "vicious", name: "Vicious", description: "Boosts crits." },
    ],
  },
  states: {
    type: "states",
    label: "States",
    entries: [
      { id: "staggered", name: "Staggered", description: "Cannot perform actions." },
    ],
  },
});
const renderDetails = (overrides: Partial<Npc> = {}, ruleLookup?: RuleLookup) =>
  render(
    <NpcStatDetails
      npc={{ ...BASE_NPC, ...overrides }}
      ruleLookup={ruleLookup}
    />,
  );
const regionItems = (name: string) =>
  within(screen.getByRole("region", { name }))
    .getAllByRole("listitem")
    .map((el) => el.textContent);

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
      talents: [{ name: "Adversary 1", description: "Upgrade checks." }],
    });
    expect(regionItems("Talents")).toEqual(["Adversary 1: Upgrade checks."]);
  });

  it("renders abilities with name and description", () => {
    renderDetails({
      abilities: [{ name: "Darkvision", description: "See in dim light." }],
    });
    expect(regionItems("Abilities")).toEqual(["Darkvision: See in dim light."]);
  });

  it("renders weapons with skill, damage, critical, range, and qualities", () => {
    const sword = {
      ...CLUB,
      name: "Sword",
      damage: 6,
      critical: 3,
      qualities: ["Pierce 2", "Vicious 1"],
    };
    renderDetails({ weapons: [sword] });
    expect(regionItems("Weapons")).toEqual([
      "Sword · Melee · Dmg 6 · Crit 3 · Engaged (Pierce 2, Vicious 1)",
    ]);
  });

  it("omits weapon critical and qualities when absent or empty", () => {
    renderDetails({ weapons: [CLUB] });
    expect(regionItems("Weapons")).toEqual(["Club · Melee · Dmg 4 · Engaged"]);
  });

  it("renders equipment items when present", () => {
    renderDetails({ equipment: ["Leather armor", "Torch"] });
    expect(regionItems("Equipment")).toEqual(["Leather armor", "Torch"]);
  });

  it("renders DM notes when non-empty", () => {
    renderDetails({ notes: "  Secretly loyal.  " });
    const region = screen.getByRole("region", { name: "DM Notes" });
    expect(region).toHaveTextContent("Secretly loyal.");
  });

  it("omits empty optional sections and whitespace-only DM notes", () => {
    renderDetails({ notes: "   \n\t  " });
    expect(screen.queryAllByRole("region")).toEqual([]);
    expect(screen.queryAllByRole("heading")).toEqual([]);
  });

  it("renders weapon qualities as hoverable and pinnable rule popups", () => {
    const qualities = [
      "[[qualities:pierce|Pierce 2]]",
      "[[qualities:vicious|Vicious 1]]",
    ];
    renderDetails({ weapons: [{ ...CLUB, qualities }] }, LOOKUP);
    expect(regionItems("Weapons")).toEqual([
      "Club · Melee · Dmg 4 · Engaged (Pierce 2, Vicious 1)",
    ]);
    const pierce = screen.getByRole("button", { name: "Pierce 2" });
    expect(screen.getByRole("button", { name: "Vicious 1" })).toBeVisible();
    fireEvent.mouseEnter(pierce);
    const dialog = screen.getByRole("dialog", { name: "Pierce" });
    expect(dialog).toHaveAttribute("data-pinned", "false");
    expect(dialog).toHaveTextContent("Ignores soak.");
    fireEvent.click(pierce);
    fireEvent.mouseLeave(pierce);
    expect(screen.getByRole("dialog", { name: "Pierce" })).toHaveAttribute(
      "data-pinned",
      "true",
    );
  });

  it("renders rule popups in talent and ability names and descriptions", () => {
    renderDetails(
      {
        talents: [
          { name: "[[states:staggered]] Blow", description: "Causes [[states:staggered]]." },
        ],
        abilities: [
          { name: "[[qualities:pierce]] Aura", description: "Grants [[qualities:vicious|Vicious 1]]." },
        ],
      },
      LOOKUP,
    );
    const triggers = screen.getAllByRole("button", { name: "Staggered" });
    expect(triggers).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Pierce" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Vicious 1" })).toBeVisible();
    fireEvent.mouseEnter(triggers[0]!);
    expect(screen.getByRole("dialog", { name: "Staggered" })).toHaveTextContent(
      "Cannot perform actions.",
    );
  });

  it("renders rule popups in equipment items", () => {
    renderDetails({ equipment: ["Rune blade ([[qualities:pierce|Pierce 2]])"] }, LOOKUP);
    expect(regionItems("Equipment")).toEqual(["Rune blade (Pierce 2)"]);
    fireEvent.mouseEnter(screen.getByRole("button", { name: "Pierce 2" }));
    expect(screen.getByRole("dialog", { name: "Pierce" })).toBeVisible();
  });

  it("renders rule popups in DM notes", () => {
    renderDetails({ notes: "Starts [[states:staggered]] in round 1." }, LOOKUP);
    expect(screen.getByRole("region", { name: "DM Notes" })).toHaveTextContent(
      "Starts Staggered in round 1.",
    );
    fireEvent.mouseEnter(screen.getByRole("button", { name: "Staggered" }));
    expect(screen.getByRole("dialog", { name: "Staggered" })).toBeVisible();
  });
});
