import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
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

function renderDrawer(
  language: Language = "fr",
  copy: (text: string) => Promise<void> = () => Promise.resolve(),
) {
  const onClose = vi.fn<() => void>();
  render(
    <LanguageContext value={language}>
      <NamesDrawer
        sections={SECTIONS}
        random={seeded()}
        copy={copy}
        onClose={onClose}
      />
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

  describe("copying a name", () => {
    afterEach(() => vi.useRealTimers());

    const rowText = (i: number) => rows().at(i)?.textContent ?? "";
    const clickFirst = () => {
      const row = rows().at(0);
      if (!row) throw new Error("no row");
      fireEvent.click(within(row).getByRole("button"));
    };
    const advance = (ms: number) =>
      act(() => {
        vi.advanceTimersByTime(ms);
      });
    const flush = () => act(() => Promise.resolve());

    it("copies the name exactly as shown and says so for 1.2 s", async () => {
      vi.useFakeTimers();
      const copy = vi.fn<(text: string) => Promise<void>>(() =>
        Promise.resolve(),
      );
      renderDrawer("fr", copy);
      generate();
      const shown = rows().at(0)?.querySelector("span")?.textContent;
      clickFirst();
      await flush();
      expect(copy).toHaveBeenCalledWith(shown);
      expect(rowText(0)).toContain("Copié");
      advance(1199);
      expect(rowText(0)).toContain("Copié");
      advance(1);
      expect(rowText(0)).not.toContain("Copié");
      expect(rowText(0)).toMatch(/[FM]$/);
    });

    it("says it could not copy when the clipboard write fails", async () => {
      renderDrawer("fr", () => Promise.reject(new Error("denied")));
      generate();
      clickFirst();
      await flush();
      expect(rowText(0)).toContain("Copie impossible");
      expect(rowText(1)).not.toContain("Copie impossible");
    });

    it("says it in English", async () => {
      renderDrawer("en");
      generate("Generate");
      clickFirst();
      await flush();
      expect(rowText(0)).toContain("Copied");
    });
  });
});
