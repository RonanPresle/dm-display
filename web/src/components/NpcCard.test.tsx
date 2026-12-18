import { npcSchema, type NpcRecord } from "@dm-display/shared";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LanguageContext } from "../i18n/useCatalog";
import type { NpcAddControl } from "../hooks/useNpcAddToCombat";
import { NpcCard } from "./NpcCard";

const control = (o: Partial<NpcAddControl> = {}) => ({
  value: "1",
  added: null,
  valid: true,
  onChange: vi.fn<(value: string) => void>(),
  onAdd: vi.fn<() => void>(),
  ...o,
});

const BASE_NPC: NpcRecord = {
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
    defense: { melee: 1, ranged: 2 },
  }),
  id: "eldoria/city-guard",
  world: "eldoria",
  filename: "city-guard.json",
};
const IDLE = { selected: false, onSelect: () => {} };
const renderCard = (o: Partial<NpcRecord> = {}, showWorld?: boolean) =>
  render(
    <NpcCard {...IDLE} npc={{ ...BASE_NPC, ...o }} showWorld={showWorld} />,
  );
const imgByName = (name: string) => screen.getByRole("img", { name });

describe("NpcCard", () => {
  it("shows the name in the chosen Language, falling back to French", () => {
    const name = { fr: "Garde", en: "Guard" };
    const card = (n: NpcRecord["name"]) => (
      <LanguageContext value="en">
        <NpcCard {...IDLE} npc={{ ...BASE_NPC, name: n }} />
      </LanguageContext>
    );
    const { rerender } = render(card(name));
    expect(screen.getByRole("button", { name: "Guard" })).toBeVisible();
    rerender(card("Garde"));
    expect(screen.getByRole("button", { name: "Garde" })).toBeVisible();
  });

  it("renders NPC name and core derived stats in the card header", () => {
    renderCard();
    const heading = within(screen.getByRole("article")).getByRole("heading", {
      level: 3,
    });
    const toggle = within(heading).getByRole("button", { name: "City Guard" });
    expect(toggle).toHaveTextContent("City Guard");
    expect(toggle).toHaveTextContent("Enc. 4 · Bl. 5 · Déf. 1/2");
  });

  it("renders distinct adversary type badges for minion, rival, and nemesis", () => {
    const labels = { minion: "Sbire", rival: "Rival", nemesis: "Némésis" };
    const classes = (["minion", "rival", "nemesis"] as const).map((type) => {
      const { unmount } = renderCard({ type });
      const cls = screen.getByText(labels[type]).className;
      unmount();
      return cls;
    });
    expect(new Set(classes).size).toBe(3);
  });

  it("renders strain threshold only when defined", () => {
    const { rerender } = renderCard({ strainThreshold: 12 });
    expect(screen.getByText(/Str\. 12/)).toBeVisible();
    rerender(<NpcCard {...IDLE} npc={BASE_NPC} />);
    expect(screen.queryByText(/Str\./)).not.toBeInTheDocument();
  });

  it("renders world badge only when showWorld is true", () => {
    const { rerender } = renderCard({}, true);
    expect(screen.getByText("eldoria")).toBeVisible();
    rerender(<NpcCard {...IDLE} npc={BASE_NPC} />);
    expect(screen.queryByText("eldoria")).not.toBeInTheDocument();
  });

  it("renders URL-encoded portrait image outside the name button", () => {
    renderCard({ world: "old world", portrait: "pnj/city guard.png" });
    const img = imgByName("Portrait de City Guard");
    const url = "/api/worlds/old%20world/images/pnj/city%20guard.png";
    expect(img).toHaveAttribute("src", url);
    expect(img).toHaveAttribute("decoding", "async");
    expect(img).toHaveAttribute("loading", "lazy");
    expect(screen.getByRole("button")).not.toContainElement(img);
  });

  it("renders initials placeholder when portrait is missing", () => {
    renderCard();
    const ph = imgByName("Initiales de City Guard");
    expect(ph).toHaveTextContent("CG");
  });

  it("falls back to placeholder on portrait error and retries on URL change", () => {
    const { rerender } = renderCard({ portrait: "missing.png" });
    fireEvent.error(imgByName("Portrait de City Guard"));
    expect(imgByName("Initiales de City Guard")).toBeVisible();
    rerender(
      <NpcCard {...IDLE} npc={{ ...BASE_NPC, portrait: "fixed.png" }} />,
    );
    const fixed = "/api/worlds/eldoria/images/fixed.png";
    expect(imgByName("Portrait de City Guard")).toHaveAttribute("src", fixed);
  });

  it("never expands in place: the sheet is not in the card", () => {
    renderCard();
    fireEvent.click(screen.getByRole("button", { name: "City Guard" }));
    expect(screen.queryByLabelText("Caractéristiques")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "City Guard" }),
    ).not.toHaveAttribute("aria-expanded");
  });

  it("selects on a click anywhere on the card and on the name button", () => {
    const onSelect = vi.fn<(npc: NpcRecord) => void>();
    render(<NpcCard {...IDLE} npc={BASE_NPC} onSelect={onSelect} />);
    fireEvent.click(screen.getByRole("article"));
    fireEvent.click(screen.getByText(/Enc\. 4/));
    fireEvent.click(screen.getByRole("button", { name: "City Guard" }));
    expect(onSelect).toHaveBeenCalledTimes(3);
    expect(onSelect).toHaveBeenCalledWith(BASE_NPC);
  });

  it("marks the selected card with aria-pressed and the accent border", () => {
    const { rerender } = render(<NpcCard {...IDLE} npc={BASE_NPC} />);
    const btn = screen.getByRole("button", { name: "City Guard" });
    const card = screen.getByRole("article");
    expect(btn).toHaveAttribute("aria-pressed", "false");
    expect(card).not.toHaveClass("border-accent");
    rerender(<NpcCard {...IDLE} npc={BASE_NPC} selected />);
    expect(btn).toHaveAttribute("aria-pressed", "true");
    expect(card).toHaveClass("border-accent", "shadow-md");
  });

  const zoom = () =>
    screen.queryByRole("button", {
      name: "Agrandir le portrait de City Guard",
    });

  it("invokes onPortraitClick without selecting the card when portrait is clicked", () => {
    const fn = vi.fn<(s: string) => void>();
    const onSelect = vi.fn<(npc: NpcRecord) => void>();
    render(
      <NpcCard
        {...IDLE}
        npc={{ ...BASE_NPC, portrait: "g.png" }}
        onPortraitClick={fn}
        onSelect={onSelect}
      />,
    );
    fireEvent.click(zoom()!);
    expect(fn).toHaveBeenCalledWith("/api/worlds/eldoria/images/g.png");
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("renders no zoom button when portrait is missing or fails to load", () => {
    const fn = vi.fn<(s: string) => void>();
    const { rerender } = render(
      <NpcCard {...IDLE} npc={BASE_NPC} onPortraitClick={fn} />,
    );
    expect(zoom()).not.toBeInTheDocument();
    rerender(
      <NpcCard
        {...IDLE}
        npc={{ ...BASE_NPC, portrait: "b.png" }}
        onPortraitClick={fn}
      />,
    );
    fireEvent.error(imgByName("Portrait de City Guard"));
    expect(zoom()).not.toBeInTheDocument();
  });

  it("shows the short stats line and an add form only with an addControl", () => {
    const { rerender } = render(<NpcCard {...IDLE} npc={BASE_NPC} />);
    expect(screen.getByText("Enc. 4 · Bl. 5 · Déf. 1/2")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Au combat" })).toBeNull();
    rerender(
      <NpcCard
        {...IDLE}
        npc={{ ...BASE_NPC, strainThreshold: 6 }}
        addControl={control()}
      />,
    );
    expect(
      screen.getByText("Enc. 4 · Bl. 5 · Str. 6 · Déf. 1/2"),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Au combat" })).toBeEnabled();
  });

  it("does not select the card when the form is used", () => {
    const onSelect = vi.fn<(npc: NpcRecord) => void>();
    const addControl = control();
    render(
      <NpcCard
        {...IDLE}
        npc={BASE_NPC}
        addControl={addControl}
        onSelect={onSelect}
      />,
    );
    fireEvent.click(screen.getByRole("spinbutton"));
    fireEvent.click(screen.getByRole("button", { name: "Au combat" }));
    expect(addControl.onAdd).toHaveBeenCalledOnce();
    expect(onSelect).not.toHaveBeenCalled();
  });
});
