import { npcSchema, type NpcRecord } from "@dm-display/shared";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  addCombatants,
  type Combatant,
  type CombatantColor,
} from "../utils/combatState";
import { CombatView } from "./CombatView";

const guard: NpcRecord = {
  ...npcSchema.parse({
    name: "City Guard",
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
  }),
  id: "eldoria/guard",
  world: "eldoria",
  filename: "guard.json",
};

const mount = (combatants: Combatant[] = [], showWorld = false) => {
  const onAdd = vi.fn<(npc: NpcRecord, count: number) => void>();
  const onWoundsChange = vi.fn<(id: string, wounds: number) => void>();
  const onStrainChange = vi.fn<(id: string, strain: number) => void>();
  const onColorChange =
    vi.fn<(id: string, color: CombatantColor | null) => void>();
  const onRemove = vi.fn<(id: string) => void>();
  const props = {
    npcs: [guard],
    showWorld,
    combatants,
    onAdd,
    onWoundsChange,
    onStrainChange,
    onColorChange,
    onRemove,
  };
  const result = render(<CombatView {...props} />);
  return {
    ...result,
    onAdd,
    onWoundsChange,
    onStrainChange,
    onColorChange,
    onRemove,
  };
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
    const { onAdd } = mount([], true);
    expect(screen.getByRole("option", { name: "City Guard (eldoria)" })).toBe(
      screen.getByRole("option"),
    );
    fireEvent.change(screen.getByRole("spinbutton", { name: "Quantity" }), {
      target: { value: "2" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(onAdd).toHaveBeenCalledWith(guard, 2);
  });

  it("renders a CombatantCard for each active combatant and hides empty state", () => {
    mount(addCombatants([], guard, 2));
    expect(screen.getByText("2 combatants")).toBeVisible();
    const list = screen.getByRole("list", { name: "Active combatants" });
    expect(within(list).getAllByRole("article")).toHaveLength(2);
    expect(
      within(list)
        .getAllByRole("heading")
        .map((h) => h.textContent),
    ).toEqual(["City Guard #1", "City Guard #2"]);
    expect(
      screen.queryByText(/No combatants in the fight yet/),
    ).not.toBeInTheDocument();
  });

  it("uses singular label when exactly one combatant is active", () => {
    mount(addCombatants([], guard, 1));
    expect(screen.getByText("1 combatant")).toBeVisible();
  });

  it("forwards wounds changes with combatant id", () => {
    const combatants = addCombatants([], guard, 2);
    const { onWoundsChange } = mount(combatants);
    const secondCard = screen.getAllByRole("article")[1]!;
    fireEvent.click(
      within(secondCard).getByRole("button", { name: "Increase Wounds" }),
    );
    expect(onWoundsChange).toHaveBeenCalledWith(combatants[1]!.id, 1);
  });

  it("forwards strain changes with combatant id", () => {
    const nemesis = { ...addCombatants([], guard, 1)[0]!, strainThreshold: 10 };
    const { onStrainChange } = mount([nemesis]);
    fireEvent.click(screen.getByRole("button", { name: "Increase Strain" }));
    expect(onStrainChange).toHaveBeenCalledWith(nemesis.id, 1);
  });

  it("forwards token color changes with combatant id", () => {
    const combatants = addCombatants([], guard, 1);
    const { onColorChange } = mount(combatants);
    fireEvent.click(screen.getByRole("button", { name: "Sky" }));
    expect(onColorChange).toHaveBeenCalledWith(combatants[0]!.id, "sky");
  });

  it("forwards individual combatant removal with id", () => {
    const combatants = addCombatants([], guard, 2);
    const { onRemove } = mount(combatants);
    fireEvent.click(
      screen.getByRole("button", { name: "Remove City Guard #2" }),
    );
    expect(onRemove).toHaveBeenCalledWith(combatants[1]!.id);
  });
});
