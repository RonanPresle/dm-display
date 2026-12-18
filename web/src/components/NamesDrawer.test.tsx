import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { LanguageContext } from "../i18n/useCatalog";
import type { Language } from "../utils/language";
import type { NameSection } from "../utils/nameGenerator";
import { createFakeTimers, type FakeTimers } from "../test/fakeTimers";
import { initialNameSession } from "../utils/nameSession";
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
  robot: {
    kind: "robot",
    series: ["KX", "RZ"],
    unit: "Unité",
    maxNumber: 99,
    nicknames: range("Nick", 30),
    nicknameChance: 0.5,
  },
  deity: {
    kind: "deity",
    first: { F: range("Df", 30), M: range("Dm", 30) },
    epithets: range("E", 30).map((e) => ({ fr: `des ${e}`, en: `of ${e}` })),
  },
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

/** Stands in for the shell, which keeps the session while the drawer is closed. */
function Host({
  random,
  timers,
  copy,
  onClose,
}: {
  random: () => number;
  timers: FakeTimers;
  copy: (text: string) => Promise<void>;
  onClose: () => void;
}) {
  const [session, setSession] = useState(() => initialNameSession(SECTIONS));
  const [open, setOpen] = useState(true);
  return (
    <>
      <button type="button" onClick={() => setOpen(!open)}>
        toggle
      </button>
      {open && (
        <NamesDrawer
          sections={SECTIONS}
          session={session}
          onSession={setSession}
          random={random}
          timers={timers}
          copy={copy}
          onClose={onClose}
        />
      )}
    </>
  );
}

function renderDrawer(
  language: Language = "fr",
  copy: (text: string) => Promise<void> = () => Promise.resolve(),
  timers: FakeTimers = createFakeTimers(),
) {
  const onClose = vi.fn<() => void>();
  render(
    <LanguageContext value={language}>
      <Host random={seeded()} timers={timers} copy={copy} onClose={onClose} />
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
    ).toEqual(["Humain", "Nain", "Divinité", "Robot", "Animal"]);
  });

  it("labels the drawer in English", () => {
    renderDrawer("en");
    const select = screen.getByRole("combobox", { name: "Type" });
    expect(
      within(select)
        .getAllByRole("option")
        .map((o) => o.textContent),
    ).toEqual(["Human", "Dwarf", "Deity", "Robot", "Pet"]);
    expect(
      screen.getByRole("dialog", { name: "Name generator" }),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Generate" })).toBeVisible();
    expect(screen.getByRole("radio", { name: "All" })).toBeChecked();
  });

  it.each<[Language, RegExp]>([
    ["fr", /^Df\d+ des E\d+F$/],
    ["en", /^Df\d+ of E\d+F$/],
  ])("shows the deity epithet in the Language (%s)", (language, expected) => {
    renderDrawer(language);
    fireEvent.change(screen.getByRole("combobox", { name: "Type" }), {
      target: { value: "deity" },
    });
    fireEvent.click(screen.getByRole("radio", { name: "F" }));
    expect(rows()).toHaveLength(10);
    for (const row of rows()) expect(row.textContent).toMatch(expected);
  });

  it("re-words an already generated deity batch when the Language changes", () => {
    const host = (language: Language) => (
      <LanguageContext value={language}>
        <Host
          random={seeded()}
          timers={createFakeTimers()}
          copy={() => Promise.resolve()}
          onClose={vi.fn<() => void>()}
        />
      </LanguageContext>
    );
    const { rerender } = render(host("fr"));
    fireEvent.change(screen.getByRole("combobox", { name: "Type" }), {
      target: { value: "deity" },
    });
    const french = rows().map((r) => r.textContent);
    rerender(host("en"));
    const english = rows().map((r) => r.textContent);
    for (const row of french) expect(row).toMatch(/ des E/);
    for (const row of english) expect(row).toMatch(/ of E/);
    expect(english.map((r) => r?.split(" ")[0])).toEqual(
      french.map((r) => r?.split(" ")[0]),
    );
  });

  it("disables the gender control for robots", () => {
    renderDrawer();
    fireEvent.change(screen.getByRole("combobox", { name: "Type" }), {
      target: { value: "robot" },
    });
    for (const name of ["Tous", "F", "M"])
      expect(screen.getByRole("radio", { name })).toBeDisabled();
    for (const row of rows()) expect(row.textContent).not.toMatch(/(F|M)$/);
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
    for (const row of rows()) {
      expect(row.textContent).toMatch(/^Fa\d+ Nom\d+F$/);
    }
    fireEvent.click(screen.getByRole("radio", { name: "M" }));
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
    expect(rows()).toHaveLength(10);
    for (const row of rows()) expect(row.textContent).toMatch(/^Pet\d+$/);
  });

  it("makes a new batch when the type changes", () => {
    renderDrawer();
    generate();
    fireEvent.change(screen.getByRole("combobox", { name: "Type" }), {
      target: { value: "dwarf" },
    });
    expect(rows()).toHaveLength(10);
    for (const row of rows()) expect(row.textContent).toMatch(/^D[fm]\d+/);
  });

  it("keeps its batch, type and gender when closed and reopened", () => {
    renderDrawer();
    fireEvent.change(screen.getByRole("combobox", { name: "Type" }), {
      target: { value: "dwarf" },
    });
    fireEvent.click(screen.getByRole("radio", { name: "F" }));
    const before = rows().map((r) => r.textContent);
    fireEvent.click(screen.getByRole("button", { name: "toggle" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "toggle" }));
    expect(rows().map((r) => r.textContent)).toEqual(before);
    expect(screen.getByRole("combobox", { name: "Type" })).toHaveValue("dwarf");
    expect(screen.getByRole("radio", { name: "F" })).toBeChecked();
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
    const rowText = (i: number) => rows().at(i)?.textContent ?? "";
    const clickFirst = () => {
      const row = rows().at(0);
      if (!row) throw new Error("no row");
      fireEvent.click(within(row).getByRole("button"));
    };
    const flush = () => act(() => Promise.resolve());

    it("copies the name exactly as shown and says so for 1.2 s", async () => {
      const timers = createFakeTimers();
      const copy = vi.fn<(text: string) => Promise<void>>(() =>
        Promise.resolve(),
      );
      renderDrawer("fr", copy, timers);
      generate();
      const shown = rows().at(0)?.querySelector("span")?.textContent;
      clickFirst();
      await flush();
      expect(copy).toHaveBeenCalledWith(shown);
      expect(rowText(0)).toContain("Copié");
      timers.advance(1199);
      expect(rowText(0)).toContain("Copié");
      timers.advance(1);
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
