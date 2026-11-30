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

const makeHandlers = () => ({
  onAdd: vi.fn<(npc: NpcRecord, count: number) => void>(),
  onWoundsChange: vi.fn<(id: string, wounds: number) => void>(),
  onStrainChange: vi.fn<(id: string, strain: number) => void>(),
  onColorChange: vi.fn<(id: string, color: CombatantColor | null) => void>(),
  onRemove: vi.fn<(id: string) => void>(),
  onClear: vi.fn<() => void>(),
});

const mount = (combatants: Combatant[] = [], showWorld = false) => {
  const handlers = makeHandlers();
  const renderView = (list: Combatant[]) => (
    <CombatView
      npcs={[guard]}
      showWorld={showWorld}
      combatants={list}
      {...handlers}
    />
  );
  const view = render(renderView(combatants));
  return {
    ...view,
    ...handlers,
    update: (list: Combatant[]) => view.rerender(renderView(list)),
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

  it("shows Clear fight when active and swaps to Confirm clear and Cancel", () => {
    const { unmount } = mount([]);
    expect(
      screen.queryByRole("button", { name: "Clear fight" }),
    ).not.toBeInTheDocument();
    unmount();
    mount(addCombatants([], guard, 1));
    fireEvent.click(screen.getByRole("button", { name: "Clear fight" }));
    expect(
      screen.queryByRole("button", { name: "Clear fight" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Confirm clear" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeVisible();
  });

  it("cancels clear confirmation without calling onClear", () => {
    const { onClear } = mount(addCombatants([], guard, 1));
    fireEvent.click(screen.getByRole("button", { name: "Clear fight" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getByRole("button", { name: "Clear fight" })).toBeVisible();
    expect(onClear).not.toHaveBeenCalled();
  });

  it("calls onClear and resets confirmation state on Confirm clear", () => {
    const { onClear } = mount(addCombatants([], guard, 1));
    fireEvent.click(screen.getByRole("button", { name: "Clear fight" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm clear" }));
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Clear fight" })).toBeVisible();
  });

  it("resets clear confirmation after combatants empty out and are re-added", () => {
    const initial = addCombatants([], guard, 1);
    const { update } = mount(initial);
    fireEvent.click(screen.getByRole("button", { name: "Clear fight" }));
    update([]);
    update(initial);
    expect(screen.getByRole("button", { name: "Clear fight" })).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Confirm clear" }),
    ).not.toBeInTheDocument();
  });
});
