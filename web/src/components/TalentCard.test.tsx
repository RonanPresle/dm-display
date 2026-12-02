import type { TalentRecord } from "@dm-display/shared";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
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
    expect(within(card).getByText("Tier 1")).toBeVisible();
    expect(within(card).getByText("Passive")).toBeVisible();
    expect(within(card).getByText("Ranked: Yes")).toBeVisible();
  });

  it("renders Ranked: No when talent is not ranked", () => {
    render(
      <TalentCard
        talent={{ ...BASE, activation: "active-action", ranked: false }}
        globalLanguage="en"
      />,
    );
    expect(screen.getByText("Active (Action)")).toBeVisible();
    expect(screen.getByText("Ranked: No")).toBeVisible();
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

  it("toggles per-card FR and EN locally when both locales exist", () => {
    render(<TalentCard talent={BASE} globalLanguage="fr" />);
    const toEn = screen.getByRole("button", { name: "EN" });
    expect(toEn).toHaveAttribute("title", "Switch to EN");
    fireEvent.click(toEn);
    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent("Grit");
    expect(screen.getByText("Increase strain threshold by 1.")).toBeVisible();
    const toFr = screen.getByRole("button", { name: "FR" });
    expect(toFr).toHaveAttribute("title", "Switch to FR");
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
    expect(screen.getByText("EN only")).toBeVisible();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();

    rerender(<TalentCard talent={frOnly} globalLanguage="en" />);
    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent("Cran");
    expect(screen.getByText("FR only")).toBeVisible();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("hides toggle and fallback badge when single locale matches preferred", () => {
    const enOnly: TalentRecord = { ...BASE, fr: undefined };
    const frOnly: TalentRecord = { ...BASE, en: undefined };
    const { rerender } = render(
      <TalentCard talent={enOnly} globalLanguage="en" />,
    );
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByText(/only$/i)).not.toBeInTheDocument();

    rerender(<TalentCard talent={frOnly} globalLanguage="fr" />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByText(/only$/i)).not.toBeInTheDocument();
  });

  it("renders GFM Markdown in descriptions and escapes raw HTML", () => {
    const description =
      "Use **bold**.\n\n- First\n\n| A |\n| - |\n| B |\n\n<script>x</script><img src=x onerror=x>";
    const { container } = render(
      <TalentCard
        talent={{ ...BASE, fr: { name: "Cran", description } }}
        globalLanguage="fr"
      />,
    );
    expect(container.querySelector("strong")).toHaveTextContent("bold");
    expect(container.querySelector("li")).toHaveTextContent("First");
    expect(container.querySelector("td")).toHaveTextContent("B");
    expect(container.querySelector("script")).toBeNull();
    expect(container.querySelector("img")).toBeNull();
  });

  it("degrades unresolved rule tokens to plain text without brackets", () => {
    const talent: TalentRecord = {
      ...BASE,
      fr: { name: "Cran", description: "Applique [[states:missing|Missing]]." },
    };
    render(<TalentCard talent={talent} globalLanguage="fr" />);
    const card = screen.getByRole("article");
    expect(card).toHaveTextContent("Applique Missing.");
    expect(card.textContent).not.toContain("[[");
  });
});
