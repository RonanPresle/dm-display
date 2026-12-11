import { npcSchema, type NpcRecord } from "@dm-display/shared";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { addCombatants, type Combatant } from "../utils/combatState";
import { CombatStatsPanel } from "./CombatStatsPanel";

type Props = Parameters<typeof CombatStatsPanel>[0];
const characteristics = Object.fromEntries(
  ["brawn", "agility", "intellect", "cunning", "willpower", "presence"].map(
    (k, i) => [k, i ? 2 : 3],
  ),
);
const NPC: NpcRecord = {
  ...npcSchema.parse({
    name: "City Guard",
    type: "minion",
    characteristics,
    soak: 4,
    woundThreshold: 5,
    defense: { melee: 1, ranged: 2 },
  }),
  id: "eldoria/city-guard",
  world: "eldoria",
  filename: "city-guard.json",
};
const BASE = addCombatants([], NPC, 2)[1]!;
const IMAGES = "/api/worlds/eldoria/images";
const byRole = (r: string, name: string) => screen.getByRole(r, { name });
const img = () => byRole("img", "City Guard portrait");
const zoom = () =>
  screen.queryByRole("button", { name: "Zoom portrait of City Guard" });
const mount = (o: Partial<Props> = {}, c?: Partial<Combatant>) => {
  const onClose = vi.fn<() => void>();
  const p: Props = { combatant: { ...BASE, ...c }, npc: NPC, onClose, ...o };
  const ui = (npc?: NpcRecord) => <CombatStatsPanel {...p} npc={npc} />;
  const v = render(ui(p.npc));
  return { ...v, onClose, setNpc: (n?: NpcRecord) => v.rerender(ui(n)) };
};

describe("CombatStatsPanel", () => {
  it("renders landmark, heading with instance number, and adversary badges", () => {
    const labels = { minion: "Minion", rival: "Rival", nemesis: "Nemesis" };
    const classes = (["minion", "rival", "nemesis"] as const).map((type) => {
      const { unmount } = mount({}, { type });
      const el = within(byRole("complementary", "Combatant stats"));
      const h3 = el.getByRole("heading", { level: 3 });
      expect(h3).toHaveTextContent("City Guard #2");
      const cls = el.getByText(labels[type]).className;
      unmount();
      return cls;
    });
    expect(new Set(classes).size).toBe(3);
  });

  it("calls onClose when clicking the close button", () => {
    const { onClose } = mount();
    fireEvent.click(byRole("button", "Close stats"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("renders summary stats with optional strain and NpcStatDetails", () => {
    const { setNpc } = mount({ npc: { ...NPC, strainThreshold: 12 } });
    for (const s of ["Soak 4", "Wounds 5", "Strain 12", "Defense 1/2"])
      expect(screen.getByText(s)).toBeVisible();
    expect(screen.getByLabelText("Characteristics")).toBeVisible();
    setNpc(NPC);
    expect(screen.queryByText(/Strain/)).not.toBeInTheDocument();
  });

  it("shows fallback message when npc is unavailable", () => {
    mount({ npc: undefined });
    const msg =
      "Full NPC stats are unavailable because this NPC is no longer in the loaded data.";
    expect(screen.getByText(msg)).toBeVisible();
    expect(screen.queryByLabelText("Characteristics")).not.toBeInTheDocument();
  });

  it("renders URL-encoded portrait without zoom button by default", () => {
    const { setNpc } = mount();
    expect(screen.queryByRole("img")).toBeNull();
    setNpc({ ...NPC, world: "old world", portrait: "a b/city guard.png" });
    const url = "/api/worlds/old%20world/images/a%20b/city%20guard.png";
    expect(img()).toHaveAttribute("src", url);
    expect(zoom()).toBeNull();
  });

  it("wraps portrait in zoom button invoking onPortraitClick", () => {
    const onPortraitClick = vi.fn<(src: string) => void>();
    mount({ npc: { ...NPC, portrait: "g.png" }, onPortraitClick });
    fireEvent.click(zoom()!);
    expect(onPortraitClick).toHaveBeenCalledWith(`${IMAGES}/g.png`);
  });

  it("hides portrait on load error and retries on URL change", () => {
    const onPortraitClick = vi.fn<(src: string) => void>();
    const npc = { ...NPC, portrait: "missing.png" };
    const { setNpc } = mount({ npc, onPortraitClick });
    fireEvent.error(img());
    expect(screen.queryByRole("img")).toBeNull();
    expect(zoom()).toBeNull();
    setNpc({ ...NPC, portrait: "fixed.png" });
    expect(img()).toHaveAttribute("src", `${IMAGES}/fixed.png`);
  });
});
