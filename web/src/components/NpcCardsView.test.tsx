import { npcSchema, type NpcRecord } from "@dm-display/shared";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { NpcCardsView } from "./NpcCardsView";

const makeNpc = (id: string, name: string, world: string): NpcRecord => ({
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
  }),
  id: `${world}/${id}`,
  world,
  filename: `${id}.json`,
});

describe("NpcCardsView", () => {
  it("renders the NPC count and a card for each NPC", () => {
    const npcs = [
      makeNpc("guard", "City Guard", "eldoria"),
      makeNpc("captain", "Watch Captain", "frostholm"),
    ];
    render(<NpcCardsView npcs={npcs} showWorld={false} />);

    expect(screen.getByText("2 NPCs")).toBeVisible();
    expect(screen.getAllByRole("article")).toHaveLength(2);
    expect(screen.getByRole("button", { name: "City Guard" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Watch Captain" })).toBeVisible();
  });

  it("passes showWorld to cards so world badges render only when enabled", () => {
    const npcs = [
      makeNpc("guard", "City Guard", "eldoria"),
      makeNpc("captain", "Watch Captain", "frostholm"),
    ];
    const { rerender } = render(<NpcCardsView npcs={npcs} showWorld={true} />);

    expect(screen.getByText("eldoria")).toBeVisible();
    expect(screen.getByText("frostholm")).toBeVisible();

    rerender(<NpcCardsView npcs={npcs} showWorld={false} />);
    expect(screen.queryByText("eldoria")).not.toBeInTheDocument();
    expect(screen.queryByText("frostholm")).not.toBeInTheDocument();
  });

  it("renders an empty state message when npcs is empty", () => {
    render(<NpcCardsView npcs={[]} showWorld={false} />);

    expect(screen.getByText("0 NPCs")).toBeVisible();
    expect(screen.getByText("No NPCs found in this world.")).toBeVisible();
    expect(screen.queryAllByRole("article")).toHaveLength(0);
  });

  it("filters NPCs by searchQuery, shows matched count, and notifies onSearchChange", () => {
    const onSearchChange = vi.fn();
    const npcs = [
      makeNpc("guard", "City Guard", "eldoria"),
      makeNpc("captain", "Watch Captain", "frostholm"),
    ];
    render(
      <NpcCardsView
        npcs={npcs}
        showWorld={false}
        searchQuery="captain"
        onSearchChange={onSearchChange}
      />,
    );

    const input = screen.getByRole("searchbox", { name: "Search NPCs" });
    expect(input).toHaveValue("captain");
    expect(screen.getByText("1 of 2 NPCs")).toBeVisible();
    expect(screen.getAllByRole("article")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Watch Captain" })).toBeVisible();

    fireEvent.change(input, { target: { value: "guard" } });
    expect(onSearchChange).toHaveBeenCalledWith("guard");
  });

  it("shows a quick Clear button only while searching and clears on click", () => {
    const onSearchChange = vi.fn();
    const npcs = [makeNpc("guard", "City Guard", "eldoria")];
    const { rerender } = render(
      <NpcCardsView
        npcs={npcs}
        showWorld={false}
        searchQuery=""
        onSearchChange={onSearchChange}
      />,
    );
    expect(
      screen.queryByRole("button", { name: "Clear" }),
    ).not.toBeInTheDocument();

    rerender(
      <NpcCardsView
        npcs={npcs}
        showWorld={false}
        searchQuery="guard"
        onSearchChange={onSearchChange}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(onSearchChange).toHaveBeenCalledWith("");
  });
});
