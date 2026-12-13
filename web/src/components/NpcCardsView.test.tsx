import { npcSchema, type NpcRecord } from "@dm-display/shared";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LanguageContext } from "../i18n/useCatalog";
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

    expect(screen.getByText("2 PNJ")).toBeVisible();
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

    expect(screen.getByText("0 PNJ")).toBeVisible();
    expect(screen.getByText("Aucun PNJ dans ce monde.")).toBeVisible();
    expect(screen.queryAllByRole("article")).toHaveLength(0);
  });

  const guard = makeNpc("guard", "City Guard", "eldoria");
  const captain = makeNpc("captain", "Watch Captain", "frostholm");
  const btn = (name: string) => screen.queryByRole("button", { name });
  const spy = () => vi.fn<(q: string) => void>();
  const view = (q: string, fn = spy(), npcs = [guard, captain]) => (
    <NpcCardsView
      npcs={npcs}
      showWorld={false}
      searchQuery={q}
      onSearchChange={fn}
    />
  );

  it("filters NPCs by searchQuery, shows matched count, and notifies onSearchChange", () => {
    const onChange = spy();
    render(view("captain", onChange));
    const input = screen.getByRole("searchbox", { name: "Rechercher des PNJ" });
    expect(input).toHaveValue("captain");
    expect(screen.getByText("1 sur 2 PNJ")).toBeVisible();
    expect(screen.getAllByRole("article")).toHaveLength(1);
    expect(btn("Watch Captain")).toBeVisible();
    fireEvent.change(input, { target: { value: "guard" } });
    expect(onChange).toHaveBeenCalledWith("guard");
  });

  it("shows a quick Clear button only while searching and clears on click", () => {
    const onChange = spy();
    const { rerender } = render(view("", onChange, [guard]));
    expect(btn("Effacer")).not.toBeInTheDocument();
    rerender(view("guard", onChange, [guard]));
    fireEvent.click(btn("Effacer")!);
    expect(onChange).toHaveBeenCalledWith("");
  });

  it("renders empty search state with Clear search button when no NPC matches", () => {
    const onChange = spy();
    render(view("  dragon  ", onChange, [guard]));
    expect(screen.getByText("0 sur 1 PNJ")).toBeVisible();
    expect(
      screen.getByText("Aucun PNJ ne correspond à « dragon »."),
    ).toBeVisible();
    fireEvent.click(btn("Effacer la recherche")!);
    expect(onChange).toHaveBeenCalledWith("");
  });

  it("forwards onAddToCombat to rendered NpcCard instances", () => {
    const onAdd = vi.fn<(npc: NpcRecord, count: number) => void>();
    render(
      <NpcCardsView npcs={[guard]} showWorld={false} onAddToCombat={onAdd} />,
    );
    fireEvent.change(
      screen.getByRole("spinbutton", { name: "Quantité pour City Guard" }),
      { target: { value: "3" } },
    );
    fireEvent.click(screen.getByRole("button", { name: "Au combat" }));
    expect(onAdd).toHaveBeenCalledWith(guard, 3);
  });

  it("shows the NPCs in English when the Language is English", () => {
    const npcs = [guard, makeNpc("mage", "Frost Mage", "frostholm")];
    const view = (query: string) => (
      <LanguageContext value="en">
        <NpcCardsView
          npcs={npcs}
          showWorld={false}
          searchQuery={query}
          onAddToCombat={vi.fn<(npc: NpcRecord, count: number) => void>()}
        />
      </LanguageContext>
    );
    const { rerender } = render(view(""));
    expect(screen.getByText("2 NPCs")).toBeVisible();
    expect(
      screen.getByRole("searchbox", { name: "Search NPCs" }),
    ).toBeVisible();
    expect(screen.getAllByText("Minion")).toHaveLength(2);
    expect(screen.getAllByText("Soak 4")).toHaveLength(2);
    expect(screen.getAllByRole("button", { name: "To combat" })).toHaveLength(
      2,
    );
    rerender(view("mage"));
    expect(screen.getByText("1 of 2 NPCs")).toBeVisible();
    rerender(view("dragon"));
    expect(screen.getByText('No NPCs match "dragon".')).toBeVisible();
  });
});
