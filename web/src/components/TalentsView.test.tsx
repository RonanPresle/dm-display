import type { TalentRecord } from "@dm-display/shared";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { LanguageContext } from "../i18n/useCatalog";
import { DEFAULT_TALENT_FILTERS } from "../utils/talentFilter";
import { TalentsView } from "./TalentsView";

const BASE: TalentRecord = {
  id: "grit",
  tier: 1,
  activation: "passive",
  ranked: false,
  isCustom: false,
  name: { fr: "Cran", en: "Grit" },
  description: { fr: "FR", en: "EN" },
};
const mk = (
  id: string,
  tier: 1 | 2,
  name: TalentRecord["name"],
): TalentRecord => ({
  ...BASE,
  id,
  tier,
  name,
  description: "FR",
});
/** Keeps the filters like the app shell does, above the view. */
function Harness({ talents }: { talents: TalentRecord[] }) {
  const [filters, setFilters] = useState(DEFAULT_TALENT_FILTERS);
  return (
    <TalentsView
      talents={talents}
      filters={filters}
      onFiltersChange={setFilters}
      highlightedId={null}
      onEdit={() => {}}
      onNew={() => {}}
      onDuplicate={() => {}}
      onClearFilters={() => setFilters(DEFAULT_TALENT_FILTERS)}
    />
  );
}
const view = (talents: TalentRecord[]) => render(<Harness talents={talents} />);

const EMPTY =
  "Aucun talent trouvé dans DATA_DIR/talents. Ajoutez un fichier .json puis cliquez sur Actualiser.";
const EXTRA = [
  ["parry", 2, "Parade", "active-incidental-out-of-turn", true, "Terrinoth"],
  ["bought", 1, "Achat d'infos", "active-action", false, "CRB p.72"],
] as const;
const SAMPLE: TalentRecord[] = [
  { ...BASE, ranked: true, source: "CRB p.73" },
  ...EXTRA.map(([id, tier, fr, activation, ranked, source]) => ({
    ...mk(id, tier, fr),
    activation,
    ranked,
    source,
  })),
];
const names = () =>
  screen.queryAllByRole("heading", { level: 3 }).map((h) => h.textContent);
const q = (role: string, name: string) => screen.queryByRole(role, { name });
const change = (role: string, name: string, value: string) =>
  fireEvent.change(screen.getByRole(role, { name }), { target: { value } });

describe("TalentsView highlight", () => {
  const show = (highlightedId: string | null) =>
    render(
      <TalentsView
        talents={SAMPLE}
        filters={DEFAULT_TALENT_FILTERS}
        onFiltersChange={() => {}}
        onClearFilters={() => {}}
        highlightedId={highlightedId}
        onEdit={() => {}}
        onNew={() => {}}
        onDuplicate={() => {}}
      />,
    );
  it("puts the highlighted talent first with the accent border", () => {
    show("parry");
    expect(names()).toEqual(["Parade", "Achat d'infos", "Cran"]);
    const [first, second] = screen.getAllByRole("article");
    expect(first).toHaveClass("border-accent");
    expect(second).not.toHaveClass("border-accent");
  });
  it("keeps the usual order without a highlight", () => {
    show(null);
    expect(names()).toEqual(["Achat d'infos", "Cran", "Parade"]);
    expect(screen.getAllByRole("article")[0]).not.toHaveClass("border-accent");
  });
});

describe("TalentsView", () => {
  it("renders empty state when no talents exist", () => {
    view([]);
    expect(screen.getByText(EMPTY)).toBeVisible();
  });

  it("renders sorted talent cards in active language with count", () => {
    view([mk("parry", 2, "Parade"), BASE, mk("bought", 1, "Achat d'infos")]);
    expect(screen.getByText("3 talents")).toBeVisible();
    const names = screen
      .getAllByRole("heading", { level: 3 })
      .map((h) => h.textContent);
    expect(names).toEqual(["Achat d'infos", "Cran", "Parade"]);
  });

  it("sorts by name in the screen Language and has no language toggle", () => {
    const zed = { ...mk("zed", 1, { fr: "Zèle", en: "Alacrity" }) };
    render(
      <LanguageContext value="en">
        <Harness talents={[BASE, zed]} />
      </LanguageContext>,
    );
    expect(names()).toEqual(["Alacrity", "Grit"]);
    expect(q("group", "Talent language")).toBeNull();
    expect(q("button", "FR")).toBeNull();
  });

  it("filters talents across languages by name and description, not source", () => {
    view(SAMPLE);
    const box = screen.getByRole("searchbox", {
      name: "Rechercher des talents",
    });
    expect(box).toHaveAttribute("placeholder", "Nom ou description…");
    fireEvent.change(box, { target: { value: "Grit" } });
    expect(names()).toEqual(["Cran"]);
    expect(screen.getByText("1 sur 3 talents")).toBeVisible();
    fireEvent.change(box, { target: { value: "Terrinoth" } });
    expect(names()).toEqual([]);
    fireEvent.change(box, { target: { value: "CRAN" } });
    expect(names()).toEqual(["Cran"]);
  });

  it("filters talents by tier", () => {
    view(SAMPLE);
    change("combobox", "Rang", "2");
    expect(names()).toEqual(["Parade"]);
    expect(screen.getByText("1 sur 3 talents")).toBeVisible();
  });

  it("filters talents by activation", () => {
    view(SAMPLE);
    const sel = screen.getByRole("combobox", { name: "Activation" });
    expect(within(sel).getAllByRole("option")).toHaveLength(6);
    fireEvent.change(sel, { target: { value: "active-action" } });
    expect(names()).toEqual(["Achat d'infos"]);
  });

  it("filters by ranked and combines with search and metadata filters", () => {
    view(SAMPLE);
    change("combobox", "Cumulable", "ranked");
    expect(names()).toEqual(["Cran", "Parade"]);
    change("combobox", "Rang", "1");
    change("searchbox", "Rechercher des talents", "cran");
    expect(names()).toEqual(["Cran"]);
    expect(screen.getByText("1 sur 3 talents")).toBeVisible();
  });

  it("clears active filters from the toolbar button", () => {
    view(SAMPLE);
    expect(q("button", "Effacer")).toBeNull();
    change("combobox", "Rang", "2");
    fireEvent.click(q("button", "Effacer")!);
    expect(names()).toEqual(["Achat d'infos", "Cran", "Parade"]);
    expect(screen.getByText("3 talents")).toBeVisible();
    expect(q("button", "Effacer")).toBeNull();
  });

  it("renders empty-match state and resets filters via Réinitialiser les filtres", () => {
    view(SAMPLE);
    change("searchbox", "Rechercher des talents", "nonexistent");
    expect(screen.getByText("0 sur 3 talents")).toBeVisible();
    const empty = "Aucun talent ne correspond aux filtres.";
    expect(screen.getByText(empty)).toBeVisible();
    // The empty state carries its own Effacer, after the bar's.
    fireEvent.click(screen.getAllByRole("button", { name: "Effacer" }).at(-1)!);
    expect(names()).toEqual(["Achat d'infos", "Cran", "Parade"]);
  });

  it("keeps the Filter bar and its title when no talents exist", () => {
    view([]);
    expect(q("searchbox", "Rechercher des talents")).toBeVisible();
    expect(q("combobox", "Rang")).toBeVisible();
    expect(screen.getByRole("heading", { name: "Talents" })).toBeVisible();
    expect(screen.getByText("0 talent")).toBeVisible();
  });

  const CUSTOM_T: TalentRecord = {
    ...mk("house", 1, "Maison"),
    ranked: true,
    isCustom: true,
    source: "House",
  };
  const MIXED = [...SAMPLE, CUSTOM_T];

  it("filters talents by origin across All, Official, and Custom", () => {
    view(MIXED);
    const sel = screen.getByRole("combobox", { name: "Origine" });
    expect(
      within(sel)
        .getAllByRole("option")
        .map((o) => o.textContent),
    ).toEqual(["Toutes origines", "Officiels", "Maison"]);
    expect(sel).toHaveValue("all");
    fireEvent.change(sel, { target: { value: "official" } });
    expect(names()).toEqual(["Achat d'infos", "Cran", "Parade"]);
    expect(screen.getByText("3 sur 4 talents")).toBeVisible();
    fireEvent.change(sel, { target: { value: "custom" } });
    expect(names()).toEqual(["Maison"]);
    expect(screen.getByText("1 sur 4 talents")).toBeVisible();
    fireEvent.change(sel, { target: { value: "all" } });
    expect(names()).toEqual(["Achat d'infos", "Cran", "Maison", "Parade"]);
    expect(screen.getByText("4 talents")).toBeVisible();
  });

  it("combines origin filter with search, tier, activation, and ranked", () => {
    const custom2: TalentRecord = {
      ...mk("house2", 2, "Maison 2"),
      activation: "active-action",
      ranked: false,
      isCustom: true,
      source: "House",
    };
    view([...MIXED, custom2]);
    change("combobox", "Origine", "custom");
    change("combobox", "Rang", "1");
    change("combobox", "Activation", "passive");
    change("combobox", "Cumulable", "ranked");
    change("searchbox", "Rechercher des talents", "maison");
    expect(names()).toEqual(["Maison"]);
    expect(screen.getByText("1 sur 5 talents")).toBeVisible();
  });

  it("restores origin filter to All via Effacer", () => {
    view(MIXED);
    change("combobox", "Origine", "custom");
    fireEvent.click(screen.getByRole("button", { name: "Effacer" }));
    expect(screen.getByRole("combobox", { name: "Origine" })).toHaveValue(
      "all",
    );
    expect(names()).toEqual(["Achat d'infos", "Cran", "Maison", "Parade"]);
  });

  it("shows empty state when filtering Custom with zero custom talents", () => {
    view(SAMPLE);
    change("combobox", "Origine", "custom");
    expect(screen.getByText("0 sur 3 talents")).toBeVisible();
    expect(
      screen.getByText("Aucun talent ne correspond aux filtres."),
    ).toBeVisible();
    fireEvent.click(screen.getAllByRole("button", { name: "Effacer" }).at(-1)!);
    expect(screen.getByRole("combobox", { name: "Origine" })).toHaveValue(
      "all",
    );
    expect(names()).toEqual(["Achat d'infos", "Cran", "Parade"]);
  });

  it("reads its toolbar and counts in the screen Language", () => {
    render(
      <LanguageContext value="en">
        <Harness talents={SAMPLE} />
      </LanguageContext>,
    );
    change("combobox", "Tier", "2");
    expect(screen.getByText("1 of 3 talents")).toBeVisible();
    const act = screen.getByRole("combobox", { name: "Activation" });
    expect(within(act).getByRole("option", { name: "Passive" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Clear" })).toBeVisible();
  });
});

describe("TalentsView create actions", () => {
  it("offers New talent, and Duplicate on every card, Official ones too", () => {
    const onNew = vi.fn<() => void>();
    const onDuplicate = vi.fn<(talent: TalentRecord) => void>();
    render(
      <TalentsView
        talents={SAMPLE}
        filters={DEFAULT_TALENT_FILTERS}
        onFiltersChange={() => {}}
        onClearFilters={() => {}}
        highlightedId={null}
        onEdit={() => {}}
        onNew={onNew}
        onDuplicate={onDuplicate}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "+ Nouveau talent" }));
    expect(onNew).toHaveBeenCalledOnce();

    fireEvent.click(
      screen.getByRole("button", { name: "Dupliquer Parade en talent maison" }),
    );
    expect(onDuplicate).toHaveBeenCalledWith(SAMPLE[1]);
    expect(screen.getAllByRole("button", { name: /^Dupliquer/ })).toHaveLength(
      SAMPLE.length,
    );
  });
});
