import type { TalentRecord } from "@dm-display/shared";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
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
  "No talents found in DATA_DIR/talents. Add a .json file and click Refresh.";

const SAMPLE: TalentRecord[] = [
  { ...BASE, ranked: true, source: "CRB p.73" },
  {
    ...BASE,
    id: "parry",
    tier: 2,
    activation: "active-incidental-out-of-turn",
    ranked: true,
    source: "Realms of Terrinoth",
    fr: { name: "Parade", description: "FR" },
    en: { name: "Parry", description: "EN" },
  },
  {
    ...BASE,
    id: "bought",
    tier: 1,
    activation: "active-action",
    source: "CRB p.72",
    fr: { name: "Achat d'infos", description: "FR" },
    en: { name: "Bought Info", description: "EN" },
  },
];
const names = () =>
  screen.queryAllByRole("heading", { level: 3 }).map((h) => h.textContent);
const pick = (name: string, value: string) =>
  fireEvent.change(screen.getByRole("combobox", { name }), {
    target: { value },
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

  it("renders global FR/EN language switcher and invokes onLanguageChange", () => {
    const onChange = spy();
    view([BASE], onChange);
    const g = screen.getByRole("group", { name: "Talent language" });
    const btn = (n: string) => within(g).getByRole("button", { name: n });
    expect(btn("FR")).toHaveAttribute("aria-pressed", "true");
    expect(btn("EN")).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(btn("EN"));
    expect(onChange).toHaveBeenCalledWith("en");
  });

  it("filters talents across languages and by source via live search", () => {
    view(SAMPLE);
    const input = screen.getByRole("searchbox", { name: "Search talents" });
    expect(input).toHaveAttribute("placeholder", "Search talents in FR or EN…");
    fireEvent.change(input, { target: { value: "Grit" } });
    expect(names()).toEqual(["Cran"]);
    expect(screen.getByText("1 of 3 talents")).toBeVisible();
    fireEvent.change(input, { target: { value: "Terrinoth" } });
    expect(names()).toEqual(["Parade"]);
  });

  it("filters talents by tier", () => {
    view(SAMPLE);
    pick("Filter by tier", "2");
    expect(names()).toEqual(["Parade"]);
    expect(screen.getByText("1 of 3 talents")).toBeVisible();
  });

  it("filters talents by activation", () => {
    view(SAMPLE);
    const select = screen.getByRole("combobox", {
      name: "Filter by activation",
    });
    expect(within(select).getAllByRole("option")).toHaveLength(6);
    fireEvent.change(select, { target: { value: "active-action" } });
    expect(names()).toEqual(["Achat d'infos"]);
  });

  it("filters by ranked and combines with search and metadata filters", () => {
    view(SAMPLE);
    pick("Filter by ranked", "ranked");
    expect(names()).toEqual(["Cran", "Parade"]);
    pick("Filter by tier", "1");
    fireEvent.change(
      screen.getByRole("searchbox", { name: "Search talents" }),
      {
        target: { value: "CRB" },
      },
    );
    expect(names()).toEqual(["Cran"]);
    expect(screen.getByText("1 of 3 talents")).toBeVisible();
  });
});
