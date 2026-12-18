import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LanguageContext } from "../i18n/useCatalog";
import type { Language } from "../utils/language";
import type { NameSection } from "../utils/nameGenerator";
import { NamesDrawer } from "./NamesDrawer";

const range = (prefix: string, n: number) =>
  Array.from({ length: n }, (_, i) => `${prefix}${i}`);

const SECTIONS: Record<string, NameSection> = {
  human: {
    kind: "person",
    first: { F: range("Fa", 30), M: range("Mo", 30) },
    last: range("Nom", 30),
  },
  pet: { kind: "single", names: range("Pet", 30) },
  dwarf: {
    kind: "person",
    first: { F: range("Df", 30), M: range("Dm", 30) },
    last: range("Dn", 30),
  },
};

function seeded() {
  let n = 0;
  return () => (n++ * 0.137) % 1;
}

function renderDrawer(language: Language = "fr") {
  const onClose = vi.fn<() => void>();
  render(
    <LanguageContext value={language}>
      <NamesDrawer sections={SECTIONS} random={seeded()} onClose={onClose} />
    </LanguageContext>,
  );
  return onClose;
}

const rows = () => screen.getAllByRole("listitem");
const generate = (label = "Générer") =>
  fireEvent.click(screen.getByRole("button", { name: label }));

describe("NamesDrawer", () => {
  it("offers the available types in order, labelled in the Language", () => {
    renderDrawer();
    const select = screen.getByRole("combobox", { name: "Type" });
    expect(
      within(select)
        .getAllByRole("option")
        .map((o) => o.textContent),
    ).toEqual(["Humain", "Nain", "Animal"]);
  });

  it("labels the drawer in English", () => {
    renderDrawer("en");
    const select = screen.getByRole("combobox", { name: "Type" });
    expect(
      within(select)
        .getAllByRole("option")
        .map((o) => o.textContent),
    ).toEqual(["Human", "Dwarf", "Pet"]);
    expect(
      screen.getByRole("dialog", { name: "Name generator" }),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Generate" })).toBeVisible();
    expect(screen.getByRole("radio", { name: "All" })).toBeChecked();
  });

  it("shows ten names after Générer, each with an F or M hint", () => {
    renderDrawer();
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
    generate();
    expect(rows()).toHaveLength(10);
    for (const row of rows()) expect(row.textContent).toMatch(/(F|M)$/);
  });

  it("generates only the chosen gender", () => {
    renderDrawer();
    fireEvent.click(screen.getByRole("radio", { name: "F" }));
    generate();
    for (const row of rows()) {
      expect(row.textContent).toMatch(/^Fa\d+ Nom\d+F$/);
    }
    fireEvent.click(screen.getByRole("radio", { name: "M" }));
    generate();
    for (const row of rows())
      expect(row.textContent).toMatch(/^Mo\d+ Nom\d+M$/);
  });

  it("disables the gender control and shows no hint for a type without gender", () => {
    renderDrawer();
    fireEvent.change(screen.getByRole("combobox", { name: "Type" }), {
      target: { value: "pet" },
    });
    for (const name of ["Tous", "F", "M"])
      expect(screen.getByRole("radio", { name })).toBeDisabled();
    generate();
    expect(rows()).toHaveLength(10);
    for (const row of rows()) expect(row.textContent).toMatch(/^Pet\d+$/);
  });

  it("clears the shown names when the type changes", () => {
    renderDrawer();
    generate();
    fireEvent.change(screen.getByRole("combobox", { name: "Type" }), {
      target: { value: "dwarf" },
    });
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  });

  it("closes with its button and a backdrop click, not a panel click", () => {
    const onClose = renderDrawer();
    const dialog = screen.getByRole("dialog", { name: "Générateur de noms" });
    fireEvent.click(within(dialog).getByRole("heading"));
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(dialog);
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Fermer les noms" }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
