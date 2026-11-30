import { npcSchema, type NpcRecord } from "@dm-display/shared";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { Combatant } from "../utils/combatState";
import { CombatView } from "./CombatView";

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

const makeNpc = (id: string, name: string, world: string): NpcRecord => ({
  ...BASE,
  id: `${world}/${id}`,
  name,
  world,
  filename: `${id}.json`,
});

const guard = makeNpc("guard", "City Guard", "eldoria");

const mount = (
  combatants: Combatant[] = [],
  npcs: NpcRecord[] = [guard],
  showWorld = false,
) => {
  const onAdd = vi.fn<(npc: NpcRecord, count: number) => void>();
  render(
    <CombatView
      npcs={npcs}
      showWorld={showWorld}
      combatants={combatants}
      onAdd={onAdd}
    />,
  );
  return onAdd;
};

describe("CombatView", () => {
  it("shows empty-fight state when no combatants are active", () => {
    mount([]);
    expect(
      screen.getByText(
        "No combatants in the fight yet. Choose an NPC above to start combat.",
      ),
    ).toBeVisible();
    expect(
      screen.queryByRole("list", { name: "Active combatants" }),
    ).not.toBeInTheDocument();
  });

  it("renders CombatNpcPicker with world labels and forwards onAdd", () => {
    const onAdd = mount([], [guard], true);
    expect(screen.getByRole("option", { name: "City Guard (eldoria)" })).toBe(
      screen.getByRole("option"),
    );
    fireEvent.change(screen.getByRole("spinbutton", { name: "Quantity" }), {
      target: { value: "2" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(onAdd).toHaveBeenCalledWith(guard, 2);
  });
});
