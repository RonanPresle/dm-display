import type { ValidationWarning } from "@dm-display/shared";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LanguageContext } from "../i18n/useCatalog";
import type { Language } from "../utils/language";
import { WarningsDrawer } from "./WarningsDrawer";

const WARNINGS: ValidationWarning[] = [
  { path: "faerun/npcs/bad.json", code: "notAFile", params: {} },
  { path: "music.json", code: "brandNewCode", params: {} },
  {
    path: "faerun/npcs/bad.json",
    code: "tooSmall",
    params: { field: "woundThreshold" },
  },
];

function renderDrawer(language: Language = "fr") {
  const onClose = vi.fn<() => void>();
  render(
    <LanguageContext value={language}>
      <WarningsDrawer warnings={WARNINGS} onClose={onClose} />
    </LanguageContext>,
  );
  return onClose;
}

const messages = (file: HTMLElement) =>
  within(file)
    .getAllByRole("listitem")
    .map((li) => li.textContent);

describe("WarningsDrawer", () => {
  it("groups the warnings by file with French messages and counts", () => {
    renderDrawer();
    const dialog = screen.getByRole("dialog", { name: "Avertissements" });
    expect(dialog).toHaveTextContent("3 avertissements dans 2 fichiers");
    const bad = within(dialog).getByRole("region", {
      name: "faerun/npcs/bad.json",
    });
    expect(messages(bad)).toEqual([
      "Ce n'est pas un fichier",
      "Valeur trop petite dans « woundThreshold »",
    ]);
    const music = within(dialog).getByRole("region", { name: "music.json" });
    expect(messages(music)).toEqual(["Erreur inconnue (brandNewCode)"]);
  });

  it("reads the warnings in the screen Language", () => {
    renderDrawer("en");
    const dialog = screen.getByRole("dialog", { name: "Warnings" });
    expect(dialog).toHaveTextContent("3 warnings in 2 files");
    const music = within(dialog).getByRole("region", { name: "music.json" });
    expect(messages(music)).toEqual(["Unknown error (brandNewCode)"]);
  });

  it("closes with its button and a backdrop click, not a panel click", () => {
    const onClose = renderDrawer();
    const dialog = screen.getByRole("dialog", { name: "Avertissements" });
    fireEvent.click(within(dialog).getByRole("heading"));
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(dialog);
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.click(
      screen.getByRole("button", { name: "Fermer les avertissements" }),
    );
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
