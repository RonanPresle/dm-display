import type { TalentRecord } from "@dm-display/shared";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LanguageContext } from "../i18n/useCatalog";
import { createRuleLookup } from "../utils/ruleLookup";
import { TalentCard } from "./TalentCard";

const BASE: TalentRecord = {
  id: "grit",
  tier: 1,
  activation: "passive",
  ranked: true,
  isCustom: false,
  fr: { name: "Cran", description: "Augmente le seuil de stress de 1." },
  en: { name: "Grit", description: "Increase strain threshold by 1." },
};

describe("TalentCard", () => {
  it("renders active language name, description, and core badges", () => {
    render(<TalentCard talent={BASE} globalLanguage="fr" />);
    const card = screen.getByRole("article");
    expect(within(card).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Cran",
    );
    expect(card).toHaveTextContent("Augmente le seuil de stress de 1.");
    expect(within(card).getByText("Rang 1")).toBeVisible();
    expect(within(card).getByText("Passif")).toBeVisible();
    expect(within(card).getByText("Cumulable")).toBeVisible();
  });

  it("renders Non cumulable when talent is not ranked", () => {
    render(
      <TalentCard
        talent={{ ...BASE, activation: "active-action", ranked: false }}
        globalLanguage="en"
      />,
    );
    expect(screen.getByText("Actif (action)")).toBeVisible();
    expect(screen.getByText("Non cumulable")).toBeVisible();
  });

  it("renders optional source badge only when defined", () => {
    const { rerender } = render(
      <TalentCard
        talent={{ ...BASE, source: "Genesys Core" }}
        globalLanguage="fr"
      />,
    );
    expect(screen.getByText("Genesys Core")).toBeVisible();
    rerender(<TalentCard talent={BASE} globalLanguage="fr" />);
    expect(screen.queryByText("Genesys Core")).not.toBeInTheDocument();
  });

  it("renders Maison badge only when talent is custom", () => {
    const { rerender } = render(
      <TalentCard talent={{ ...BASE, isCustom: true }} globalLanguage="fr" />,
    );
    expect(screen.getByText("Maison")).toBeVisible();
    rerender(<TalentCard talent={BASE} globalLanguage="fr" />);
    expect(screen.queryByText("Maison")).not.toBeInTheDocument();
  });

  it("toggles per-card FR and EN locally when both locales exist", () => {
    render(<TalentCard talent={BASE} globalLanguage="fr" />);
    const toEn = screen.getByRole("button", { name: "EN" });
    expect(toEn).toHaveAttribute("title", "Passer en EN");
    fireEvent.click(toEn);
    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent("Grit");
    expect(screen.getByText("Increase strain threshold by 1.")).toBeVisible();
    const toFr = screen.getByRole("button", { name: "FR" });
    expect(toFr).toHaveAttribute("title", "Passer en FR");
    fireEvent.click(toFr);
    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent("Cran");
  });

  it("resets per-card override when globalLanguage changes", () => {
    const { rerender } = render(
      <TalentCard talent={BASE} globalLanguage="fr" />,
    );
    fireEvent.click(screen.getByRole("button", { name: "EN" }));
    rerender(<TalentCard talent={BASE} globalLanguage="en" />);
    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent("Grit");
    rerender(<TalentCard talent={BASE} globalLanguage="fr" />);
    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent("Cran");
  });

  it("shows fallback badge and hides toggle when preferred locale is missing", () => {
    const enOnly: TalentRecord = { ...BASE, fr: undefined };
    const frOnly: TalentRecord = { ...BASE, en: undefined };
    const { rerender } = render(
      <TalentCard talent={enOnly} globalLanguage="fr" />,
    );
    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent("Grit");
    expect(screen.getByText("EN seul")).toBeVisible();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();

    rerender(<TalentCard talent={frOnly} globalLanguage="en" />);
    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent("Cran");
    expect(screen.getByText("FR seul")).toBeVisible();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("hides toggle and fallback badge when single locale matches preferred", () => {
    const enOnly: TalentRecord = { ...BASE, fr: undefined };
    const frOnly: TalentRecord = { ...BASE, en: undefined };
    const { rerender } = render(
      <TalentCard talent={enOnly} globalLanguage="en" />,
    );
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByText(/seul$/i)).not.toBeInTheDocument();

    rerender(<TalentCard talent={frOnly} globalLanguage="fr" />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByText(/seul$/i)).not.toBeInTheDocument();
  });

  it("renders GFM Markdown in descriptions and escapes raw HTML", () => {
    const description =
      "Use **bold**.\n\n- First\n\n| A |\n| - |\n| B |\n\n<script>x</script><img src=x onerror=x>";
    const fr = { name: "Cran", description };
    const { container: c } = render(
      <TalentCard talent={{ ...BASE, fr }} globalLanguage="fr" />,
    );
    expect(c.querySelector("strong")).toHaveTextContent("bold");
    expect(c.querySelector("li")).toHaveTextContent("First");
    expect(c.querySelector("td")).toHaveTextContent("B");
    expect(c.querySelector("script")).toBeNull();
    expect(c.querySelector("img")).toBeNull();
  });

  it("degrades unresolved rule tokens to plain text without brackets", () => {
    const fr = {
      name: "Cran",
      description: "Applique [[states:missing|Missing]].",
    };
    render(<TalentCard talent={{ ...BASE, fr }} globalLanguage="fr" />);
    const card = screen.getByRole("article");
    expect(card).toHaveTextContent("Applique Missing.");
    expect(card.textContent).not.toContain("[[");
  });

  it("opens and pins inline rule popups across FR and EN descriptions", () => {
    const e1 = [{ id: "disoriented", name: "Désorienté", description: "S" }];
    const e2 = [{ id: "pierce", name: "Pierce", description: "Q" }];
    const lookup = createRuleLookup({
      states: { type: "states", label: "States", entries: e1 },
      qualities: { type: "qualities", label: "Qualities", entries: e2 },
    });
    const talent: TalentRecord = {
      ...BASE,
      fr: { name: "Cran", description: "Inflige [[states:disoriented]]." },
      en: { name: "Grit", description: "Gains [[qualities:pierce|Pierce 2]]." },
    };
    const btn = (name: string) => screen.getByRole("button", { name });
    const dlg = (name: string) => screen.getByRole("dialog", { name });
    render(
      <TalentCard talent={talent} globalLanguage="fr" ruleLookup={lookup} />,
    );
    const frBtn = btn("Désorienté");
    fireEvent.mouseEnter(frBtn);
    expect(dlg("Désorienté")).toHaveTextContent("S");
    fireEvent.click(frBtn);
    fireEvent.mouseLeave(frBtn);
    expect(dlg("Désorienté")).toHaveAttribute("data-pinned", "true");
    fireEvent.click(btn("EN"));
    fireEvent.mouseEnter(btn("Pierce 2"));
    expect(dlg("Pierce")).toHaveTextContent("Q");
  });

  it("labels its badges in the screen Language", () => {
    render(
      <LanguageContext value="en">
        <TalentCard talent={{ ...BASE, isCustom: true }} globalLanguage="fr" />
      </LanguageContext>,
    );
    expect(screen.getByText("Tier 1")).toBeVisible();
    expect(screen.getByText("Passive")).toBeVisible();
    expect(screen.getByText("Ranked")).toBeVisible();
    expect(screen.getByText("Homebrew")).toBeVisible();
    expect(screen.getByRole("button", { name: "EN" })).toHaveAttribute(
      "title",
      "Switch to EN",
    );
  });
});
