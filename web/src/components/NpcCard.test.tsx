import { npcSchema, type NpcRecord } from "@dm-display/shared";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { NpcCard, type NpcCardProps } from "./NpcCard";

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

const renderCard = (
  overrides: Partial<NpcRecord> = {},
  extra: Omit<NpcCardProps, "npc"> = {},
) => render(<NpcCard npc={{ ...BASE_NPC, ...overrides }} {...extra} />);

describe("NpcCard", () => {
  it("renders NPC name and core derived stats in the card header", () => {
    renderCard();
    const card = screen.getByRole("article");
    const toggle = within(card).getByRole("button");
    expect(
      within(toggle).getByRole("heading", { level: 3, name: "City Guard" }),
    ).toBeVisible();
    expect(toggle).toHaveTextContent("Soak 4");
    expect(toggle).toHaveTextContent("Wounds 5");
    expect(toggle).toHaveTextContent("Defense 1/2");
  });

  it("renders distinct adversary type badges for minion, rival, and nemesis", () => {
    const classes = (
      [
        ["minion", "Minion"],
        ["rival", "Rival"],
        ["nemesis", "Nemesis"],
      ] as const
    ).map(([type, label]) => {
      const { unmount } = renderCard({ type });
      const cls = screen.getByText(label).className;
      unmount();
      return cls;
    });
    expect(new Set(classes).size).toBe(3);
  });

  it("renders strain threshold only when defined", () => {
    const { rerender } = renderCard({ strainThreshold: 12 });
    expect(screen.getByText("Strain 12")).toBeVisible();
    rerender(<NpcCard npc={BASE_NPC} />);
    expect(screen.queryByText(/Strain/)).not.toBeInTheDocument();
  });

  it("renders world badge only when showWorld is true", () => {
    const { rerender } = renderCard({}, { showWorld: true });
    expect(screen.getByText("eldoria")).toBeVisible();
    rerender(<NpcCard npc={BASE_NPC} />);
    expect(screen.queryByText("eldoria")).not.toBeInTheDocument();
  });

  it("renders URL-encoded portrait image outside the expand button", () => {
    renderCard({ world: "old world", portrait: "city guard.png" });
    const img = screen.getByRole("img", { name: "City Guard portrait" });
    expect(img).toHaveAttribute(
      "src",
      "/api/worlds/old%20world/assets/city%20guard.png",
    );
    expect(screen.getByRole("button")).not.toContainElement(img);
  });

  it("renders initials placeholder when portrait is missing", () => {
    renderCard();
    const placeholder = screen.getByRole("img", {
      name: "City Guard portrait placeholder",
    });
    expect(placeholder).toHaveTextContent("CG");
  });

  it("falls back to placeholder on portrait error and retries on URL change", () => {
    const { rerender } = renderCard({ portrait: "missing.png" });
    fireEvent.error(screen.getByRole("img", { name: "City Guard portrait" }));
    expect(
      screen.getByRole("img", { name: "City Guard portrait placeholder" }),
    ).toBeVisible();
    rerender(<NpcCard npc={{ ...BASE_NPC, portrait: "fixed.png" }} />);
    expect(
      screen.getByRole("img", { name: "City Guard portrait" }),
    ).toHaveAttribute("src", "/api/worlds/eldoria/assets/fixed.png");
  });
});
