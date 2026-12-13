import type { TalentRecord } from "@dm-display/shared";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LanguageContext } from "../i18n/useCatalog";
import type { TalentLanguage } from "../utils/talentDisplay";
import { TalentsView } from "./TalentsView";

const BASE: TalentRecord = {
  id: "grit",
  tier: 1,
  activation: "passive",
  ranked: false,
  isCustom: false,
  fr: { name: "Cran", description: "FR" },
  en: { name: "Grit", description: "EN" },
};
const mk = (id: string, tier: 1 | 2, name: string): TalentRecord => ({
  ...BASE,
  id,
  tier,
  fr: { name, description: "FR" },
});
const spy = () => vi.fn<(lang: TalentLanguage) => void>();
const view = (talents: TalentRecord[], onChange = spy()) =>
  render(
    <TalentsView talents={talents} language="fr" onLanguageChange={onChange} />,
  );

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
    en: undefined,
    activation,
    ranked,
    source,
  })),
];
const names = () => screen.queryAllByRole("heading").map((h) => h.textContent);
const q = (role: string, name: string) => screen.queryByRole(role, { name });
const change = (role: string, name: string, value: string) =>
  fireEvent.change(screen.getByRole(role, { name }), { target: { value } });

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

  it("renders global FR/EN language switcher and invokes onLanguageChange", () => {
    const onChange = spy();
    view([BASE], onChange);
    const g = screen.getByRole("group", { name: "Langue des talents" });
    const btn = (n: string) => within(g).getByRole("button", { name: n });
    expect(btn("FR")).toHaveAttribute("aria-pressed", "true");
    expect(btn("EN")).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(btn("EN"));
    expect(onChange).toHaveBeenCalledWith("en");
  });

  it("filters talents across languages and by source via live search", () => {
    view(SAMPLE);
    const box = screen.getByRole("searchbox", {
      name: "Rechercher des talents",
    });
    expect(box).toHaveAttribute("placeholder", "Rechercher en FR ou EN…");
    fireEvent.change(box, { target: { value: "Grit" } });
    expect(names()).toEqual(["Cran"]);
    expect(screen.getByText("1 sur 3 talents")).toBeVisible();
    fireEvent.change(box, { target: { value: "Terrinoth" } });
    expect(names()).toEqual(["Parade"]);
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
    change("searchbox", "Rechercher des talents", "CRB");
    expect(names()).toEqual(["Cran"]);
    expect(screen.getByText("1 sur 3 talents")).toBeVisible();
  });

  it("clears active filters from the toolbar button", () => {
    view(SAMPLE);
    expect(q("button", "Effacer les filtres")).toBeNull();
    change("combobox", "Rang", "2");
    fireEvent.click(q("button", "Effacer les filtres")!);
    expect(names()).toEqual(["Achat d'infos", "Cran", "Parade"]);
    expect(screen.getByText("3 talents")).toBeVisible();
    expect(q("button", "Effacer les filtres")).toBeNull();
  });

  it("renders empty-match state and resets filters via Réinitialiser les filtres", () => {
    view(SAMPLE);
    change("searchbox", "Rechercher des talents", "nonexistent");
    expect(screen.getByText("0 sur 3 talents")).toBeVisible();
    const empty = "Aucun talent ne correspond aux filtres.";
    expect(screen.getByText(empty)).toBeVisible();
    fireEvent.click(
      screen.getByRole("button", { name: "Réinitialiser les filtres" }),
    );
    expect(names()).toEqual(["Achat d'infos", "Cran", "Parade"]);
  });

  it("hides filter toolbar when no talents exist", () => {
    view([]);
    expect(q("searchbox", "Rechercher des talents")).toBeNull();
    expect(q("combobox", "Rang")).toBeNull();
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
    change("searchbox", "Rechercher des talents", "House");
    expect(names()).toEqual(["Maison"]);
    expect(screen.getByText("1 sur 5 talents")).toBeVisible();
  });

  it("restores origin filter to All via Effacer les filtres", () => {
    view(MIXED);
    change("combobox", "Origine", "custom");
    fireEvent.click(
      screen.getByRole("button", { name: "Effacer les filtres" }),
    );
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
    fireEvent.click(
      screen.getByRole("button", { name: "Réinitialiser les filtres" }),
    );
    expect(screen.getByRole("combobox", { name: "Origine" })).toHaveValue(
      "all",
    );
    expect(names()).toEqual(["Achat d'infos", "Cran", "Parade"]);
  });

  it("reads its toolbar and counts in the screen Language", () => {
    render(
      <LanguageContext value="en">
        <TalentsView talents={SAMPLE} language="fr" onLanguageChange={spy()} />
      </LanguageContext>,
    );
    change("combobox", "Tier", "2");
    expect(screen.getByText("1 of 3 talents")).toBeVisible();
    const act = screen.getByRole("combobox", { name: "Activation" });
    expect(within(act).getByRole("option", { name: "Passive" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Clear filters" })).toBeVisible();
  });
});
