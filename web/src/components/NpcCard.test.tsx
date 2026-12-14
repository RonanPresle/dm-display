import { npcSchema, type NpcRecord } from "@dm-display/shared";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LanguageContext } from "../i18n/useCatalog";
import { NpcCard } from "./NpcCard";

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
const renderCard = (o: Partial<NpcRecord> = {}, showWorld?: boolean) =>
  render(<NpcCard npc={{ ...BASE_NPC, ...o }} showWorld={showWorld} />);
const imgByName = (name: string) => screen.getByRole("img", { name });

describe("NpcCard", () => {
  it("shows the name in the chosen Language, falling back to French", () => {
    const name = { fr: "Garde", en: "Guard" };
    const card = (n: NpcRecord["name"]) => (
      <LanguageContext value="en">
        <NpcCard npc={{ ...BASE_NPC, name: n }} />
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
    expect(toggle).toHaveTextContent("Encaissement 4");
    expect(toggle).toHaveTextContent("Blessures 5");
    expect(toggle).toHaveTextContent("Défense 1/2");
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
    expect(screen.getByText("Stress 12")).toBeVisible();
    rerender(<NpcCard npc={BASE_NPC} />);
    expect(screen.queryByText(/Stress/)).not.toBeInTheDocument();
  });

  it("renders world badge only when showWorld is true", () => {
    const { rerender } = renderCard({}, true);
    expect(screen.getByText("eldoria")).toBeVisible();
    rerender(<NpcCard npc={BASE_NPC} />);
    expect(screen.queryByText("eldoria")).not.toBeInTheDocument();
  });

  it("renders URL-encoded portrait image outside the name button", () => {
    renderCard({ world: "old world", portrait: "pnj/city guard.png" });
    const img = imgByName("Portrait de City Guard");
    const url = "/api/worlds/old%20world/images/pnj/city%20guard.png";
    expect(img).toHaveAttribute("src", url);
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
    rerender(<NpcCard npc={{ ...BASE_NPC, portrait: "fixed.png" }} />);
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
    render(<NpcCard npc={BASE_NPC} onSelect={onSelect} />);
    fireEvent.click(screen.getByRole("article"));
    fireEvent.click(screen.getByText("Encaissement 4"));
    fireEvent.click(screen.getByRole("button", { name: "City Guard" }));
    expect(onSelect).toHaveBeenCalledTimes(3);
    expect(onSelect).toHaveBeenCalledWith(BASE_NPC);
  });

  it("marks the selected card with aria-pressed and the accent border", () => {
    const { rerender } = render(<NpcCard npc={BASE_NPC} />);
    const btn = screen.getByRole("button", { name: "City Guard" });
    const card = screen.getByRole("article");
    expect(btn).toHaveAttribute("aria-pressed", "false");
    expect(card).not.toHaveClass("border-accent");
    rerender(<NpcCard npc={BASE_NPC} selected />);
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
      <NpcCard npc={BASE_NPC} onPortraitClick={fn} />,
    );
    expect(zoom()).not.toBeInTheDocument();
    rerender(
      <NpcCard npc={{ ...BASE_NPC, portrait: "b.png" }} onPortraitClick={fn} />,
    );
    fireEvent.error(imgByName("Portrait de City Guard"));
    expect(zoom()).not.toBeInTheDocument();
  });

  it("submits default quantity 1 to onAddToCombat without selecting the card", () => {
    const onAdd = vi.fn<(npc: NpcRecord, count: number) => void>();
    const onSelect = vi.fn<(npc: NpcRecord) => void>();
    render(
      <NpcCard npc={BASE_NPC} onAddToCombat={onAdd} onSelect={onSelect} />,
    );
    const qty = screen.getByRole("spinbutton", {
      name: "Quantité pour City Guard",
    });
    expect(qty).toHaveValue(1);
    fireEvent.click(screen.getByRole("button", { name: "Au combat" }));
    expect(onAdd).toHaveBeenCalledWith(BASE_NPC, 1);
    fireEvent.click(screen.getByRole("spinbutton"));
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("submits custom quantity N and resets quantity input to 1", () => {
    const onAdd = vi.fn<(npc: NpcRecord, count: number) => void>();
    render(<NpcCard npc={BASE_NPC} onAddToCombat={onAdd} />);
    const qty = screen.getByRole("spinbutton", {
      name: "Quantité pour City Guard",
    });
    fireEvent.change(qty, { target: { value: "4" } });
    fireEvent.click(screen.getByRole("button", { name: "Au combat" }));
    expect(onAdd).toHaveBeenCalledWith(BASE_NPC, 4);
    expect(qty).toHaveValue(1);
  });

  it("disables Add to combat for invalid quantities", () => {
    const onAdd = vi.fn<(npc: NpcRecord, count: number) => void>();
    render(<NpcCard npc={BASE_NPC} onAddToCombat={onAdd} />);
    const qty = screen.getByRole("spinbutton", {
      name: "Quantité pour City Guard",
    });
    const btn = screen.getByRole("button", { name: "Au combat" });
    for (const bad of ["0", "", "-2", "1.5"]) {
      fireEvent.change(qty, { target: { value: bad } });
      expect(btn).toBeDisabled();
      fireEvent.submit(btn.closest("form")!);
    }
    expect(onAdd).not.toHaveBeenCalled();
  });

  it("shows brief Added N status feedback for 1500ms and resets timer on re-add", () => {
    vi.useFakeTimers();
    try {
      const { unmount } = render(
        <NpcCard
          npc={BASE_NPC}
          onAddToCombat={vi.fn<(npc: NpcRecord, count: number) => void>()}
        />,
      );
      const qty = screen.getByRole("spinbutton", {
        name: "Quantité pour City Guard",
      });
      const btn = screen.getByRole("button", { name: "Au combat" });
      fireEvent.change(qty, { target: { value: "2" } });
      fireEvent.click(btn);
      expect(screen.getByRole("status")).toHaveTextContent(
        "Ajouté au combat ×2",
      );
      act(() => {
        vi.advanceTimersByTime(1000);
      });
      fireEvent.click(btn);
      expect(screen.getByRole("status")).toHaveTextContent(
        "Ajouté au combat ×1",
      );
      act(() => {
        vi.advanceTimersByTime(1000);
      });
      expect(screen.getByRole("status")).toHaveTextContent(
        "Ajouté au combat ×1",
      );
      act(() => {
        vi.advanceTimersByTime(500);
      });
      expect(screen.queryByRole("status")).not.toBeInTheDocument();
      fireEvent.click(btn);
      unmount();
      act(() => {
        vi.advanceTimersByTime(1500);
      });
    } finally {
      vi.useRealTimers();
    }
  });
});
