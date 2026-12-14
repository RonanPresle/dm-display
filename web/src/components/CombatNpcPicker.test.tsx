import { npcSchema, type NpcRecord } from "@dm-display/shared";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { EMPTY_RULE_LOOKUP } from "../utils/ruleLookup";
import { CombatNpcPicker } from "./CombatNpcPicker";

const BASE = npcSchema.parse({
  name: "x",
  type: "minion",
  characteristics: {
    brawn: 3,
    agility: 2,
    intellect: 2,
    cunning: 2,
    willpower: 2,
    presence: 2,
  },
  soak: 4,
  woundThreshold: 5,
  defense: { melee: 0, ranged: 0 },
});

const makeNpc = (id: string, name: string, world: string, skill: string) => ({
  ...BASE,
  id: `${world}/${id}`,
  name,
  world,
  filename: `${id}.json`,
  skills: [{ id: skill.toLowerCase(), rank: 2 }],
});

const guard = makeNpc("guard", "City Guard", "eldoria", "Melee");
const archer = makeNpc("archer", "Town Archer", "frostholm", "Ranged");
const role = (r: string, name: string) => screen.getByRole(r, { name });
const setVal = (r: string, name: string, value: string) =>
  fireEvent.change(role(r, name), { target: { value } });
const optionLabels = () =>
  screen.getAllByRole<HTMLOptionElement>("option").map((o) => o.textContent);
const mount = (npcs: NpcRecord[] = [guard, archer], showWorld = false) => {
  const onAdd = vi.fn<(npc: NpcRecord, count: number) => void>();
  render(
    <CombatNpcPicker
      npcs={npcs}
      showWorld={showWorld}
      ruleLookup={EMPTY_RULE_LOOKUP}
      onAdd={onAdd}
    />,
  );
  return onAdd;
};

describe("CombatNpcPicker", () => {
  it("lists NPC options and adds 1 copy of the first NPC by default", () => {
    const onAdd = mount();
    expect(role("combobox", "PNJ à ajouter")).toHaveValue(guard.id);
    expect(optionLabels()).toEqual(["City Guard", "Town Archer"]);
    expect(role("spinbutton", "Quantité")).toHaveValue(1);
    fireEvent.click(role("button", "Ajouter"));
    expect(onAdd).toHaveBeenCalledTimes(1);
    expect(onAdd).toHaveBeenCalledWith(guard, 1);
  });

  it("appends world names to options when showWorld is true", () => {
    mount([guard, archer], true);
    expect(optionLabels()).toEqual([
      "City Guard (eldoria)",
      "Town Archer (frostholm)",
    ]);
  });

  it("adds N copies of the chosen NPC and resets quantity to 1", () => {
    const onAdd = mount();
    setVal("combobox", "PNJ à ajouter", archer.id);
    setVal("spinbutton", "Quantité", "3");
    fireEvent.click(role("button", "Ajouter"));
    expect(onAdd).toHaveBeenCalledWith(archer, 3);
    expect(role("combobox", "PNJ à ajouter")).toHaveValue(archer.id);
    expect(role("spinbutton", "Quantité")).toHaveValue(1);
  });

  it("filters NPC options via matchesNpcQuery and falls back to first match", () => {
    const onAdd = mount();
    setVal("searchbox", "Filtrer les PNJ du combat", "ranged");
    expect(role("combobox", "PNJ à ajouter")).toHaveValue(archer.id);
    expect(optionLabels()).toEqual(["Town Archer"]);
    fireEvent.click(role("button", "Ajouter"));
    expect(onAdd).toHaveBeenCalledWith(archer, 1);
  });

  it("disables controls with placeholder when npcs is empty", () => {
    mount([]);
    expect(role("combobox", "PNJ à ajouter")).toBeDisabled();
    expect(role("option", "Aucun PNJ disponible")).toBeDisabled();
    expect(role("button", "Ajouter")).toBeDisabled();
  });

  it("shows no-match placeholder and disables controls when filter matches none", () => {
    mount([guard]);
    setVal("searchbox", "Filtrer les PNJ du combat", "dragon");
    expect(role("combobox", "PNJ à ajouter")).toBeDisabled();
    expect(role("option", "Aucun PNJ ne correspond")).toBeDisabled();
    expect(role("button", "Ajouter")).toBeDisabled();
  });

  it("accepts the 1 and 20 limits", () => {
    const onAdd = mount([guard]);
    setVal("spinbutton", "Quantité", "20");
    fireEvent.click(role("button", "Ajouter"));
    expect(onAdd).toHaveBeenCalledWith(guard, 20);
  });

  it.each(["0", "-2", "1.5", "", "21", "100"])(
    "rejects invalid quantity %j and blocks submission",
    (badQty) => {
      const onAdd = mount([guard]);
      setVal("spinbutton", "Quantité", badQty);
      expect(role("button", "Ajouter")).toBeDisabled();
      fireEvent.submit(role("form", "Ajouter des adversaires"));
      expect(onAdd).not.toHaveBeenCalled();
    },
  );
});
