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
});
