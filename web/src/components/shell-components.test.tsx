import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LanguageContext } from "../i18n/useCatalog";
import type { Language } from "../utils/language";
import { ALL_WORLDS, type Page } from "../utils/pages";
import { NavBar, type NavBarProps } from "./NavBar";

function renderNavBar(
  overrides: Partial<NavBarProps> = {},
  language: Language = "fr",
) {
  const props: NavBarProps = {
    activePage: "scenario",
    onPageChange: vi.fn<(page: Page) => void>(),
    worlds: ["faerun", "eberron"].map((name) => ({ name, hasScenario: false })),
    selectedWorld: ALL_WORLDS,
    onWorldChange: vi.fn<(world: string) => void>(),
    onRefresh: vi.fn<() => void>(),
    isLoading: false,
    combatCount: 0,
    onOpenRules: vi.fn<() => void>(),
    rulesOpen: false,
    namesOpen: false,
    onToggleNames: vi.fn<() => void>(),
    translationsOpen: false,
    onToggleTranslations: vi.fn<() => void>(),
    warningCount: 0,
    warningsOpen: false,
    onToggleWarnings: vi.fn<() => void>(),
    themeToggle: null,
    onLanguageChange: vi.fn<(language: Language) => void>(),
    ...overrides,
  };
  const ui = (p: NavBarProps) => (
    <LanguageContext value={language}>
      <NavBar {...p} />
    </LanguageContext>
  );
  const view = render(ui(props));
  return {
    ...view,
    props,
    rerender: (p: NavBarProps) => view.rerender(ui(p)),
  };
}

describe("NavBar", () => {
  it("marks only the active Page tab as selected", () => {
    renderNavBar({ activePage: "combat" });
    expect(screen.getByRole("tablist", { name: "Pages" })).toBeVisible();
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((el) => el.getAttribute("aria-selected"))).toEqual([
      "false",
      "true",
      "false",
      "false",
      "false",
    ]);
    expect(tabs[1]).toHaveAccessibleName("Combat");
  });

  it("invokes onPageChange with the Page id when a tab is clicked", () => {
    const { props } = renderNavBar();
    fireEvent.click(screen.getByRole("tab", { name: "PNJ" }));
    expect(props.onPageChange).toHaveBeenCalledWith("npcs");
    fireEvent.click(screen.getByRole("tab", { name: "Illustrations" }));
    expect(props.onPageChange).toHaveBeenCalledWith("images");
  });

  it("renders Tous les mondes and discovered worlds in the World select", () => {
    renderNavBar();
    const select = screen.getByRole("combobox", { name: "Monde" });
    const opts = screen
      .getAllByRole<HTMLOptionElement>("option")
      .map((o) => `${o.value}=${o.textContent}`);
    expect(select).toHaveValue(ALL_WORLDS);
    expect(opts).toEqual([
      "=Tous les mondes",
      "faerun=faerun",
      "eberron=eberron",
    ]);
  });

  it("invokes onWorldChange when selecting a world", () => {
    const { props } = renderNavBar();
    fireEvent.change(screen.getByRole("combobox", { name: "Monde" }), {
      target: { value: "faerun" },
    });
    expect(props.onWorldChange).toHaveBeenCalledWith("faerun");
  });

  it("invokes onRefresh when the Actualiser button is clicked", () => {
    const { props } = renderNavBar();
    fireEvent.click(screen.getByRole("button", { name: "Actualiser" }));
    expect(props.onRefresh).toHaveBeenCalledTimes(1);
  });

  it("disables the Actualiser button with aria-busy while loading", () => {
    renderNavBar({ isLoading: true });
    const btn = screen.getByRole("button", { name: "Actualiser" });
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute("aria-busy", "true");
  });

  it("shows the Combatant count on the Combat tab only when it is above zero", () => {
    const { rerender, props } = renderNavBar();
    expect(screen.getByRole("tab", { name: "Combat" })).toBeVisible();
    rerender({ ...props, combatCount: 3 });
    expect(screen.getByRole("tab", { name: "Combat 3" })).toBeVisible();
  });

  it("opens the Règles drawer and reflects rulesOpen via aria-expanded", () => {
    const { rerender, props } = renderNavBar();
    const btn = screen.getByRole("button", { name: "Règles" });
    expect(btn).toHaveAttribute("aria-haspopup", "dialog");
    expect(btn).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(btn);
    expect(props.onOpenRules).toHaveBeenCalledTimes(1);
    rerender({ ...props, rulesOpen: true });
    expect(btn).toHaveAttribute("aria-expanded", "true");
  });

  it("always shows the Traductions button, between Règles and Avertissements", () => {
    const { props, rerender } = renderNavBar({ warningCount: 2 });
    const rules = screen.getByRole("button", { name: "Règles" });
    const warnings = screen.getByRole("button", { name: "Avertissements 2" });
    const follows = (a: HTMLElement, b: HTMLElement) =>
      Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    const button = screen.getByRole("button", { name: "Traductions" });
    expect(follows(rules, button)).toBe(true);
    expect(follows(button, warnings)).toBe(true);
    expect(button).toHaveAttribute(
      "title",
      "Couverture des traductions anglaises",
    );
    expect(button).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(button);
    expect(props.onToggleTranslations).toHaveBeenCalledTimes(1);
    rerender({ ...props, translationsOpen: true });
    expect(button).toHaveAttribute("aria-expanded", "true");
  });

  it("shows the Avertissements button only when there are warnings", () => {
    const { props, rerender } = renderNavBar();
    expect(
      screen.queryByRole("button", { name: /Avertissements/ }),
    ).not.toBeInTheDocument();
    rerender({ ...props, warningCount: 3 });
    const button = screen.getByRole("button", { name: "Avertissements 3" });
    expect(button).toHaveAttribute(
      "title",
      "Problèmes trouvés dans les fichiers de données",
    );
    expect(button).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(button);
    expect(props.onToggleWarnings).toHaveBeenCalledTimes(1);
    rerender({ ...props, warningCount: 3, warningsOpen: true });
    expect(button).toHaveAttribute("aria-expanded", "true");
  });

  it("shows the header in English under the English Language", () => {
    renderNavBar({}, "en");
    expect(screen.getByRole("heading", { name: "GM Screen" })).toBeVisible();
    expect(screen.getAllByRole("tab").map((t) => t.title)).toEqual(
      [1, 2, 3, 4, 5].map((n) => `Shortcut: ${n}`),
    );
    for (const name of ["Scenario", "Combat", "NPCs", "Talents"])
      expect(screen.getByRole("tab", { name })).toBeVisible();
    const world = screen.getByRole("combobox", { name: "World" });
    expect(world).toHaveDisplayValue("All worlds");
    expect(screen.getByRole("button", { name: "Rules" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Refresh" })).toBeVisible();
  });

  it("switches the Language from the FR/EN control", () => {
    const { props } = renderNavBar();
    const group = screen.getByRole("group", { name: "Langue" });
    expect(group).toHaveAttribute("title", "Langue de l’écran (raccourci : L)");
    const fr = within(group).getByRole("button", { name: "FR" });
    const en = within(group).getByRole("button", { name: "EN" });
    expect(fr).toHaveAttribute("aria-pressed", "true");
    expect(en).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(en);
    expect(props.onLanguageChange).toHaveBeenCalledWith("en");
  });

  it("keeps the other translation hidden in each label so switching moves nothing", () => {
    renderNavBar();
    const title = screen.getByRole("heading", { name: "Écran du MJ" });
    expect(within(title).getByText("GM Screen")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    const rules = screen.getByRole("button", { name: "Règles" });
    expect(within(rules).getByText("Rules")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    const npcs = screen.getByRole("tab", { name: "PNJ" });
    expect(within(npcs).getByText("NPCs")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });
});
