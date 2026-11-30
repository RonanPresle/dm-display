import { npcSchema, type NpcRecord } from "@dm-display/shared";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { Combatant } from "../utils/combatState";
import {
  CombatStatsPanel,
  type CombatStatsPanelProps,
} from "./CombatStatsPanel";

const BASE_COMBATANT: Combatant = {
  id: "c1",
  npcId: "eldoria/city-guard",
  name: "City Guard",
  type: "minion",
  woundThreshold: 5,
  instanceNumber: 2,
  wounds: 1,
  strain: 0,
  color: null,
};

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

function renderPanel(
  overrides: Partial<CombatStatsPanelProps> = {},
  combatant: Partial<Combatant> = {},
) {
  const props: CombatStatsPanelProps = {
    combatant: { ...BASE_COMBATANT, ...combatant },
    npc: BASE_NPC,
    onClose: vi.fn<() => void>(),
    ...overrides,
  };
  return { ...render(<CombatStatsPanel {...props} />), props };
}

describe("CombatStatsPanel", () => {
  it("renders combatant landmark, heading with instance number, and adversary badges", () => {
    const labels = { minion: "Minion", rival: "Rival", nemesis: "Nemesis" };
    const classes = (["minion", "rival", "nemesis"] as const).map((type) => {
      const { unmount } = renderPanel({}, { type });
      const aside = screen.getByRole("complementary", {
        name: "Combatant stats",
      });
      expect(
        within(aside).getByRole("heading", { level: 3 }),
      ).toHaveTextContent("City Guard #2");
      const cls = within(aside).getByText(labels[type]).className;
      unmount();
      return cls;
    });
    expect(new Set(classes).size).toBe(3);
  });

  it("calls onClose when clicking the close button", () => {
    const { props } = renderPanel();
    fireEvent.click(screen.getByRole("button", { name: "Close stats" }));
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it("renders summary stats with optional strain and NpcStatDetails when npc is present", () => {
    const { props, rerender } = renderPanel({
      npc: { ...BASE_NPC, strainThreshold: 12 },
    });
    expect(screen.getByText("Soak 4")).toBeVisible();
    expect(screen.getByText("Wounds 5")).toBeVisible();
    expect(screen.getByText("Strain 12")).toBeVisible();
    expect(screen.getByText("Defense 1/2")).toBeVisible();
    expect(screen.getByLabelText("Characteristics")).toBeVisible();
    rerender(<CombatStatsPanel {...props} npc={BASE_NPC} />);
    expect(screen.queryByText(/Strain/)).not.toBeInTheDocument();
  });

  it("shows fallback message when npc is unavailable", () => {
    renderPanel({ npc: undefined });
    expect(
      screen.getByText(
        "Full NPC stats are unavailable because this NPC is no longer in the loaded data.",
      ),
    ).toBeVisible();
    expect(screen.queryByLabelText("Characteristics")).not.toBeInTheDocument();
  });

  it("renders URL-encoded portrait when present without zoom button by default", () => {
    const { props, rerender } = renderPanel();
    expect(screen.queryByRole("img")).toBeNull();
    rerender(
      <CombatStatsPanel
        {...props}
        npc={{ ...BASE_NPC, world: "old world", portrait: "city guard.png" }}
      />,
    );
    expect(
      screen.getByRole("img", { name: "City Guard portrait" }),
    ).toHaveAttribute("src", "/api/worlds/old%20world/assets/city%20guard.png");
    expect(
      screen.queryByRole("button", { name: "Zoom portrait of City Guard" }),
    ).toBeNull();
  });

  it("wraps portrait in zoom button invoking onPortraitClick", () => {
    const onPortraitClick = vi.fn<(src: string) => void>();
    renderPanel({ npc: { ...BASE_NPC, portrait: "g.png" }, onPortraitClick });
    fireEvent.click(
      screen.getByRole("button", { name: "Zoom portrait of City Guard" }),
    );
    expect(onPortraitClick).toHaveBeenCalledWith(
      "/api/worlds/eldoria/assets/g.png",
    );
  });
});
