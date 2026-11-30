import { npcSchema, type NpcRecord } from "@dm-display/shared";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CombatNpcPicker } from "./CombatNpcPicker";

const CHARS = {
  brawn: 3,
  agility: 2,
  intellect: 2,
  cunning: 2,
  willpower: 2,
  presence: 2,
};

const makeNpc = (
  id: string,
  name: string,
  world: string,
  skill: string,
): NpcRecord => ({
  ...npcSchema.parse({
    name,
    type: "minion",
    characteristics: CHARS,
    soak: 4,
    woundThreshold: 5,
    defense: { melee: 0, ranged: 0 },
    skills: [{ name: skill, rank: 2 }],
  }),
  id: `${world}/${id}`,
  world,
  filename: `${id}.json`,
});

const guard = makeNpc("guard", "City Guard", "eldoria", "Melee");
const archer = makeNpc("archer", "Town Archer", "frostholm", "Ranged");
const spy = () => vi.fn<(npc: NpcRecord, count: number) => void>();
const selectEl = () => screen.getByRole("combobox", { name: "Select NPC" });
const qtyEl = () => screen.getByRole("spinbutton", { name: "Quantity" });
const addBtn = () => screen.getByRole("button", { name: "Add" });
const filterEl = () =>
  screen.getByRole("searchbox", { name: "Filter combat NPCs" });
const optionLabels = () =>
  screen.getAllByRole<HTMLOptionElement>("option").map((o) => o.textContent);

describe("CombatNpcPicker", () => {
  it("lists NPC options and adds 1 copy of the first NPC by default", () => {
    const onAdd = spy();
    render(<CombatNpcPicker npcs={[guard, archer]} onAdd={onAdd} />);
    expect(selectEl()).toHaveValue(guard.id);
    expect(optionLabels()).toEqual(["City Guard", "Town Archer"]);
    expect(qtyEl()).toHaveValue(1);

    fireEvent.click(addBtn());
    expect(onAdd).toHaveBeenCalledTimes(1);
    expect(onAdd).toHaveBeenCalledWith(guard, 1);
  });

  it("appends world names to options when showWorld is true", () => {
    render(<CombatNpcPicker npcs={[guard, archer]} showWorld onAdd={spy()} />);
    expect(optionLabels()).toEqual([
      "City Guard (eldoria)",
      "Town Archer (frostholm)",
    ]);
  });

  it("adds N copies of the chosen NPC and resets quantity to 1", () => {
    const onAdd = spy();
    render(<CombatNpcPicker npcs={[guard, archer]} onAdd={onAdd} />);
    fireEvent.change(selectEl(), { target: { value: archer.id } });
    fireEvent.change(qtyEl(), { target: { value: "3" } });
    fireEvent.click(addBtn());

    expect(onAdd).toHaveBeenCalledWith(archer, 3);
    expect(selectEl()).toHaveValue(archer.id);
    expect(qtyEl()).toHaveValue(1);
  });

  it("filters NPC options via matchesNpcQuery and falls back to first match", () => {
    const onAdd = spy();
    render(<CombatNpcPicker npcs={[guard, archer]} onAdd={onAdd} />);
    fireEvent.change(filterEl(), { target: { value: "ranged" } });

    expect(selectEl()).toHaveValue(archer.id);
    expect(optionLabels()).toEqual(["Town Archer"]);
    fireEvent.click(addBtn());
    expect(onAdd).toHaveBeenCalledWith(archer, 1);
  });

  it("disables controls with placeholder when npcs is empty", () => {
    render(<CombatNpcPicker npcs={[]} onAdd={spy()} />);
    expect(selectEl()).toBeDisabled();
    expect(
      screen.getByRole("option", { name: "No NPCs available" }),
    ).toBeDisabled();
    expect(addBtn()).toBeDisabled();
  });

  it("shows No matching NPCs and disables controls when filter matches none", () => {
    render(<CombatNpcPicker npcs={[guard]} onAdd={spy()} />);
    fireEvent.change(filterEl(), { target: { value: "dragon" } });
    expect(selectEl()).toBeDisabled();
    expect(
      screen.getByRole("option", { name: "No matching NPCs" }),
    ).toBeDisabled();
    expect(addBtn()).toBeDisabled();
  });
});
