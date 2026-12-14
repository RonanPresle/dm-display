import { npcSchema, type NpcRecord } from "@dm-display/shared";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LanguageContext } from "../i18n/useCatalog";
import { DEFAULT_NPC_FILTERS, type NpcFilters } from "../utils/npcFilters";
import { NpcCardsView, type NpcCardsViewProps } from "./NpcCardsView";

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

const noop = () => undefined;
const baseProps = {
  filters: DEFAULT_NPC_FILTERS,
  onFiltersChange: noop,
  onClearFilters: noop,
} satisfies Pick<
  NpcCardsViewProps,
  "filters" | "onFiltersChange" | "onClearFilters"
>;

describe("NpcCardsView", () => {
  it("renders the NPC count and a card for each NPC", () => {
    const npcs = [
      makeNpc("guard", "City Guard", "eldoria"),
      makeNpc("captain", "Watch Captain", "frostholm"),
    ];
    render(<NpcCardsView {...baseProps} npcs={npcs} showWorld={false} />);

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
    const { rerender } = render(
      <NpcCardsView {...baseProps} npcs={npcs} showWorld={true} />,
    );

    expect(screen.getByText("eldoria")).toBeVisible();
    expect(screen.getByText("frostholm")).toBeVisible();

    rerender(<NpcCardsView {...baseProps} npcs={npcs} showWorld={false} />);
    expect(screen.queryByText("eldoria")).not.toBeInTheDocument();
    expect(screen.queryByText("frostholm")).not.toBeInTheDocument();
  });

  it("renders an empty state message when npcs is empty", () => {
    render(<NpcCardsView {...baseProps} npcs={[]} showWorld={false} />);

    expect(screen.getByText("0 PNJ")).toBeVisible();
    expect(screen.getByText("Aucun PNJ dans ce monde.")).toBeVisible();
    expect(screen.queryAllByRole("article")).toHaveLength(0);
  });

  const guard = makeNpc("guard", "City Guard", "eldoria");
  const captain = makeNpc("captain", "Watch Captain", "frostholm");
  const btn = (name: string) => screen.queryByRole("button", { name });
  const spy = () => vi.fn<(f: NpcFilters) => void>();
  const view = (
    query: string,
    onFiltersChange = spy(),
    npcs = [guard, captain],
    onClearFilters = vi.fn<() => void>(),
    type: NpcFilters["type"] = "all",
  ) => (
    <NpcCardsView
      npcs={npcs}
      showWorld={false}
      filters={{ query, type }}
      onFiltersChange={onFiltersChange}
      onClearFilters={onClearFilters}
    />
  );

  it("filters NPCs by the search, shows the filtered count, and reports typing", () => {
    const onChange = spy();
    render(view("captain", onChange));
    const input = screen.getByRole("searchbox", { name: "Rechercher des PNJ" });
    expect(input).toHaveValue("captain");
    expect(screen.getByText("1 sur 2 PNJ")).toBeVisible();
    expect(screen.getAllByRole("article")).toHaveLength(1);
    expect(btn("Watch Captain")).toBeVisible();
    fireEvent.change(input, { target: { value: "guard" } });
    expect(onChange).toHaveBeenCalledWith({ query: "guard", type: "all" });
  });

  it("shows Effacer only while filtered and resets the bar on click", () => {
    const onClear = vi.fn<() => void>();
    const { rerender } = render(view("", spy(), [guard], onClear));
    expect(btn("Effacer")).not.toBeInTheDocument();
    rerender(view("guard", spy(), [guard], onClear));
    fireEvent.click(btn("Effacer")!);
    expect(onClear).toHaveBeenCalledOnce();
  });

  it("shows the empty sentence with its own Effacer when the filters hide everything", () => {
    const onClear = vi.fn<() => void>();
    render(view("dragon", spy(), [guard], onClear));
    expect(screen.getByText("0 sur 1 PNJ")).toBeVisible();
    expect(
      screen.getByText("Aucun PNJ ne correspond aux filtres."),
    ).toBeVisible();
    expect(screen.queryByText("Aucun PNJ dans ce monde.")).toBeNull();
    const clears = screen.getAllByRole("button", { name: "Effacer" });
    expect(clears).toHaveLength(2);
    fireEvent.click(clears[1]!);
    expect(onClear).toHaveBeenCalledOnce();
  });

  it("forwards onAddToCombat to rendered NpcCard instances", () => {
    const onAdd = vi.fn<(npc: NpcRecord, count: number) => void>();
    render(
      <NpcCardsView
        {...baseProps}
        npcs={[guard]}
        showWorld={false}
        onAddToCombat={onAdd}
      />,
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
          {...baseProps}
          npcs={npcs}
          showWorld={false}
          filters={{ query, type: "all" }}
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
    expect(screen.getByText("No NPCs match the filters.")).toBeVisible();
    expect(screen.getAllByRole("button", { name: "Clear" })).toHaveLength(2);
  });

  it("filters by type, reports the choice and counts it as filtered", () => {
    const onChange = spy();
    const rival = { ...captain, id: "w/r", type: "rival" as const };
    render(view("", onChange, [guard, rival], vi.fn<() => void>(), "rival"));
    expect(screen.getByRole("radio", { name: "Rivaux" })).toBeChecked();
    expect(screen.getByText("1 sur 2 PNJ")).toBeVisible();
    expect(btn("Effacer")).toBeVisible();
    fireEvent.click(screen.getByRole("radio", { name: "Némésis" }));
    expect(onChange).toHaveBeenCalledWith({ query: "", type: "nemesis" });
  });

  it("shows the empty state when the type hides everything", () => {
    render(view("", spy(), [guard], vi.fn<() => void>(), "nemesis"));
    expect(
      screen.getByText("Aucun PNJ ne correspond aux filtres."),
    ).toBeVisible();
  });
});
