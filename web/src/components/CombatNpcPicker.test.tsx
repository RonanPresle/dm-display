import { npcSchema, type NpcRecord } from "@dm-display/shared";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CombatNpcPicker } from "./CombatNpcPicker";

const makeNpc = (
  id: string,
  name: string,
  world: string,
  extra: Record<string, unknown> = {},
): NpcRecord => ({
  ...npcSchema.parse({
    name,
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
    ...extra,
  }),
  id: `${world}/${id}`,
  world,
  filename: `${id}.json`,
});

const guard = makeNpc("guard", "City Guard", "eldoria", {
  skills: [{ name: "Melee", rank: 2 }],
});
const archer = makeNpc("archer", "Town Archer", "frostholm", {
  skills: [{ name: "Ranged", rank: 2 }],
});

const spy = () => vi.fn<(npc: NpcRecord, count: number) => void>();

describe("CombatNpcPicker", () => {
  it("lists NPC options and adds 1 copy of the first NPC by default", () => {
    const onAdd = spy();
    render(<CombatNpcPicker npcs={[guard, archer]} onAdd={onAdd} />);

    const select = screen.getByRole("combobox", { name: "Select NPC" });
    expect(select).toHaveValue(guard.id);
    expect(
      screen
        .getAllByRole<HTMLOptionElement>("option")
        .map((o) => o.textContent),
    ).toEqual(["City Guard", "Town Archer"]);
    expect(screen.getByRole("spinbutton", { name: "Quantity" })).toHaveValue(1);

    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(onAdd).toHaveBeenCalledTimes(1);
    expect(onAdd).toHaveBeenCalledWith(guard, 1);
  });

  it("appends world names to options when showWorld is true", () => {
    render(<CombatNpcPicker npcs={[guard, archer]} showWorld onAdd={spy()} />);
    expect(
      screen
        .getAllByRole<HTMLOptionElement>("option")
        .map((o) => o.textContent),
    ).toEqual(["City Guard (eldoria)", "Town Archer (frostholm)"]);
  });

  it("adds N copies of the chosen NPC and resets quantity to 1", () => {
    const onAdd = spy();
    render(<CombatNpcPicker npcs={[guard, archer]} onAdd={onAdd} />);
    const select = screen.getByRole("combobox", { name: "Select NPC" });
    const qty = screen.getByRole("spinbutton", { name: "Quantity" });

    fireEvent.change(select, { target: { value: archer.id } });
    fireEvent.change(qty, { target: { value: "3" } });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));

    expect(onAdd).toHaveBeenCalledWith(archer, 3);
    expect(select).toHaveValue(archer.id);
    expect(qty).toHaveValue(1);
  });

  it("filters NPC options via matchesNpcQuery and falls back to first match", () => {
    const onAdd = spy();
    render(<CombatNpcPicker npcs={[guard, archer]} onAdd={onAdd} />);
    const filter = screen.getByRole("searchbox", {
      name: "Filter combat NPCs",
    });
    fireEvent.change(filter, { target: { value: "ranged" } });

    expect(screen.getByRole("combobox", { name: "Select NPC" })).toHaveValue(
      archer.id,
    );
    expect(
      screen
        .getAllByRole<HTMLOptionElement>("option")
        .map((o) => o.textContent),
    ).toEqual(["Town Archer"]);
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(onAdd).toHaveBeenCalledWith(archer, 1);
  });
});
