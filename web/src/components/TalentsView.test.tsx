import type { TalentRecord } from "@dm-display/shared";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TalentsView } from "./TalentsView";

const talent = (
  id: string,
  tier: TalentRecord["tier"],
  frName: string,
  enName: string,
): TalentRecord => ({
  id,
  tier,
  activation: "passive",
  ranked: false,
  isCustom: false,
  fr: { name: frName, description: `FR ${id}` },
  en: { name: enName, description: `EN ${id}` },
});

describe("TalentsView", () => {
  it("renders empty state when no talents exist", () => {
    render(
      <TalentsView talents={[]} language="fr" onLanguageChange={vi.fn()} />,
    );
    expect(
      screen.getByText(
        "No talents found in DATA_DIR/talents. Add a .json file and click Refresh.",
      ),
    ).toBeVisible();
  });

  it("renders sorted talent cards in active language with count", () => {
    const talents = [
      talent("parry", 2, "Parade", "Parry"),
      talent("grit", 1, "Cran", "Grit"),
      talent("bought-info", 1, "Achat d'infos", "Bought Info"),
    ];
    render(
      <TalentsView
        talents={talents}
        language="fr"
        onLanguageChange={vi.fn()}
      />,
    );
    expect(screen.getByText("3 talents")).toBeVisible();
    const names = screen
      .getAllByRole("heading", { level: 3 })
      .map((h) => h.textContent);
    expect(names).toEqual(["Achat d'infos", "Cran", "Parade"]);
  });

  it("renders global FR/EN language switcher and invokes onLanguageChange", () => {
    const onLanguageChange = vi.fn();
    render(
      <TalentsView
        talents={[talent("grit", 1, "Cran", "Grit")]}
        language="fr"
        onLanguageChange={onLanguageChange}
      />,
    );
    const group = screen.getByRole("group", { name: "Talent language" });
    const fr = within(group).getByRole("button", { name: "FR" });
    const en = within(group).getByRole("button", { name: "EN" });
    expect(fr).toHaveAttribute("aria-pressed", "true");
    expect(en).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(en);
    expect(onLanguageChange).toHaveBeenCalledWith("en");
  });
});
