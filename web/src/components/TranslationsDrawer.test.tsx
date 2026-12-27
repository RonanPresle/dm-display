import type { TranslationReport } from "@dm-display/shared";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LanguageContext } from "../i18n/useCatalog";
import type { Language } from "../utils/language";
import { TranslationsDrawer } from "./TranslationsDrawer";

const REPORT: TranslationReport = {
  complete: false,
  coverage: [
    { resource: "talents", translated: 1, total: 4 },
    { resource: "rules", translated: 2, total: 2 },
    { resource: "skills", translated: 0, total: 1 },
  ],
  missing: [
    {
      resource: "talents",
      file: "common/talents/core.json",
      name: "Cran",
      fields: [
        { path: "grit.name", fr: "Cran" },
        { path: "grit.description", fr: "Ignore [[states:staggered]]." },
      ],
    },
    {
      resource: "talents",
      file: "common/talents/custom/homebrew.json",
      name: "Garde",
      fields: [{ path: "ward.description", fr: "Un [[states:x|bouclier]]." }],
    },
    {
      resource: "skills",
      file: "common/skills.json",
      name: "Discrétion",
      fields: [{ path: "stealth.name", fr: "Discrétion" }],
    },
  ],
};

function renderDrawer(language: Language = "fr", error: string | null = null) {
  const onClose = vi.fn<() => void>();
  render(
    <LanguageContext value={language}>
      <TranslationsDrawer report={REPORT} error={error} onClose={onClose} />
    </LanguageContext>,
  );
  return onClose;
}

const fieldRows = (item: HTMLElement) =>
  within(item)
    .getAllByRole("listitem")
    .map((li) => li.textContent);

describe("TranslationsDrawer", () => {
  it("lists each item missing English with its file and French fields", () => {
    renderDrawer();
    const dialog = screen.getByRole("dialog", { name: "Traductions" });
    expect(dialog).toHaveTextContent(
      "Champs sans anglais, avec leur texte français",
    );
    const grit = within(dialog).getByRole("region", { name: "Cran" });
    expect(grit).toHaveTextContent("Talents");
    expect(grit).toHaveTextContent("common/talents/core.json");
    expect(fieldRows(grit)).toEqual([
      "grit.nameCran",
      "grit.descriptionIgnore staggered.",
    ]);
    expect(
      within(grit).getByText("Cran", { selector: "li *" }).closest("[lang]"),
    ).toHaveAttribute("lang", "fr");
    const ward = within(dialog).getByRole("region", { name: "Garde" });
    expect(ward).toHaveTextContent("common/talents/custom/homebrew.json");
    expect(fieldRows(ward)).toEqual(["ward.descriptionUn bouclier."]);
    const stealth = within(dialog).getByRole("region", { name: "Discrétion" });
    expect(stealth).toHaveTextContent("Compétences");
    expect(stealth).toHaveTextContent("common/skills.json");
  });

  it("shows the Markdown of an NPC ability, never its raw marks", () => {
    const fields = [
      {
        path: "abilities.0.description",
        fr: "**Brutal** et [[states:x|_lent_]].",
      },
    ];
    const missing = [
      { resource: "npcs" as const, file: "n.json", name: "Ogre", fields },
    ];
    render(
      <TranslationsDrawer
        report={{ ...REPORT, missing }}
        error={null}
        onClose={() => {}}
      />,
    );
    const ogre = screen.getByRole("region", { name: "Ogre" });
    expect(fieldRows(ogre)).toEqual(["abilities.0.descriptionBrutal et lent."]);
    expect(within(ogre).getByText("Brutal").tagName).toBe("STRONG");
  });

  it("shows the coverage per resource and filters the list by resource", () => {
    renderDrawer();
    const all = screen.getByRole("button", { name: "Tout 3 / 7" });
    expect(all).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Talents 1 / 4" })).toBeVisible();
    const rules = screen.getByRole("button", { name: "Règles 2 / 2" });
    fireEvent.click(rules);
    expect(rules).toHaveAttribute("aria-pressed", "true");
    expect(all).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByRole("region", { name: "Cran" })).toBeNull();
    expect(
      screen.getByText("Tout est traduit pour cette ressource."),
    ).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Talents 1 / 4" }));
    expect(screen.getByRole("region", { name: "Cran" })).toBeVisible();
  });

  it("reads its labels in the screen Language", () => {
    renderDrawer("en");
    const dialog = screen.getByRole("dialog", { name: "Translations" });
    expect(dialog).toHaveTextContent(
      "Fields without English, with their French text",
    );
    expect(screen.getByRole("button", { name: "All 3 / 7" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Rules 2 / 2" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Skills 0 / 1" })).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Close translations" }),
    ).toBeVisible();
  });

  it("shows the load error above the report", () => {
    renderDrawer("fr", "Serveur injoignable");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Traductions indisponibles : Serveur injoignable",
    );
  });

  it("closes with its button and a backdrop click, not a panel click", () => {
    const onClose = renderDrawer();
    const dialog = screen.getByRole("dialog", { name: "Traductions" });
    fireEvent.click(within(dialog).getByRole("heading", { level: 2 }));
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(dialog);
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.click(
      screen.getByRole("button", { name: "Fermer les traductions" }),
    );
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
