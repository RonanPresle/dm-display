import { npcSchema, type NpcRecord } from "@dm-display/shared";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  EMPTY_COMBAT,
  addCombatants,
  type Combatant,
} from "../utils/combatState";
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
    type: "rival",
    characteristics,
    soak: 4,
    woundThreshold: 5,
    defense: { melee: 1, ranged: 2 },
  }),
  id: "eldoria/city-guard",
  world: "eldoria",
  filename: "city-guard.json",
};
const BASE = addCombatants(EMPTY_COMBAT, NPC, 2).combatants[1]!;
const IMAGES = "/api/worlds/eldoria/images";
const byRole = (r: string, name: string) => screen.getByRole(r, { name });
const img = () => byRole("img", "Portrait de City Guard");
const zoom = () =>
  screen.queryByRole("button", { name: "Agrandir le portrait de City Guard" });
const mount = (o: Partial<Props> = {}, c?: Partial<Combatant>) => {
  const onClose = vi.fn<() => void>();
  const p: Props = { combatant: { ...BASE, ...c }, npc: NPC, onClose, ...o };
  const ui = (npc?: NpcRecord) => <CombatStatsPanel {...p} npc={npc} />;
  const v = render(ui(p.npc));
  return { ...v, onClose, setNpc: (n?: NpcRecord) => v.rerender(ui(n)) };
};

describe("CombatStatsPanel", () => {
  it("shows a Minion group's skill ranks as standing minus one", () => {
    const withSkills: NpcRecord = {
      ...NPC,
      skills: [{ id: "brawl" }, { id: "melee", rank: 4 }],
    };
    const group = { type: "minion" as const, members: 3, woundThreshold: 5 };
    const ranks = (wounds: number) => {
      const { unmount } = mount({ npc: withSkills }, { ...group, wounds });
      const items = within(screen.getByRole("region", { name: "Compétences" }))
        .getAllByRole("listitem")
        .map((li) => li.textContent);
      unmount();
      return items;
    };
    expect(ranks(0)).toEqual(["brawl 2", "melee 4"]);
    expect(ranks(6)).toEqual(["brawl 1", "melee 4"]);
    expect(ranks(11)).toEqual(["brawl", "melee 4"]);
    expect(ranks(15)).toEqual(["brawl", "melee 4"]);
  });

  it("leaves rank-less skills of a lone Rival unranked", () => {
    const rival: NpcRecord = {
      ...NPC,
      type: "rival",
      skills: [{ id: "brawl" }],
    };
    mount({ npc: rival }, { type: "rival" });
    expect(
      within(screen.getByRole("region", { name: "Compétences" }))
        .getAllByRole("listitem")
        .map((li) => li.textContent),
    ).toEqual(["brawl"]);
  });

  it("renders landmark, heading with instance number, and adversary badges", () => {
    const labels = { minion: "Sbire", rival: "Rival", nemesis: "Némésis" };
    const classes = (["minion", "rival", "nemesis"] as const).map((type) => {
      const { unmount } = mount({}, { type });
      const el = within(byRole("complementary", "Fiche du combattant"));
      const h3 = el.getByRole("heading", { level: 3 });
      expect(h3).toHaveTextContent("City Guard (2)");
      const cls = el.getByText(labels[type]).className;
      unmount();
      return cls;
    });
    expect(new Set(classes).size).toBe(3);
  });

  it("calls onClose when clicking the close button", () => {
    const { onClose } = mount();
    fireEvent.click(byRole("button", "Fermer la fiche"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("renders summary stats with optional strain and NpcSheet", () => {
    const { setNpc } = mount({ npc: { ...NPC, strainThreshold: 12 } });
    for (const s of [
      "Encaissement 4",
      "Blessures 5",
      "Stress 12",
      "Défense 1/2",
    ])
      expect(screen.getByText(s)).toBeVisible();
    expect(screen.getByLabelText("Caractéristiques")).toBeVisible();
    setNpc(NPC);
    expect(screen.queryByText(/Stress/)).not.toBeInTheDocument();
  });

  it("shows fallback message when npc is unavailable", () => {
    mount({ npc: undefined });
    const msg =
      "La fiche complète n’est pas disponible : ce PNJ n’est plus dans les données chargées.";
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

  it("opens the NPC on the PNJ Page from the Ouvrir dans PNJ button", () => {
    const onOpenInNpc = vi.fn<(npcId: string) => void>();
    mount({ onOpenInNpc });
    fireEvent.click(byRole("button", "Ouvrir dans PNJ"));
    expect(onOpenInNpc).toHaveBeenCalledWith("eldoria/city-guard");
  });

  it("hides Ouvrir dans PNJ when the NPC no longer exists", () => {
    mount({ npc: undefined, onOpenInNpc: vi.fn<() => void>() });
    expect(
      screen.queryByRole("button", { name: "Ouvrir dans PNJ" }),
    ).toBeNull();
  });
});
