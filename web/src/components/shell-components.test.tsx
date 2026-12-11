import type { ValidationWarning } from "@dm-display/shared";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ALL_WORLDS, type Page } from "../utils/pages";
import { NavBar, type NavBarProps } from "./NavBar";
import { WarningBanner } from "./WarningBanner";

function renderNavBar(overrides: Partial<NavBarProps> = {}) {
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
    themeToggle: null,
    ...overrides,
  };
  return { ...render(<NavBar {...props} />), props };
}

describe("NavBar", () => {
  it("marks only the active Page tab as selected", () => {
    renderNavBar({ activePage: "combat" });
    expect(screen.getByRole("tablist", { name: "Pages" })).toBeVisible();
    const tabs = screen
      .getAllByRole("tab")
      .map((el) => `${el.textContent}:${el.getAttribute("aria-selected")}`);
    expect(tabs).toEqual([
      "Scénario1:false",
      "Combat2:true",
      "PNJ3:false",
      "Talents4:false",
      "Images5:false",
    ]);
  });

  it("invokes onPageChange with the Page id when a tab is clicked", () => {
    const { props } = renderNavBar();
    fireEvent.click(screen.getByRole("tab", { name: "PNJ" }));
    expect(props.onPageChange).toHaveBeenCalledWith("npcs");
    fireEvent.click(screen.getByRole("tab", { name: "Images" }));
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
    expect(screen.getByRole("tab", { name: "Combat" })).toHaveTextContent(
      /^Combat2$/,
    );
    rerender(<NavBar {...props} combatCount={3} />);
    expect(screen.getByRole("tab", { name: "Combat 3" })).toBeVisible();
  });

  it("opens the Règles drawer and reflects rulesOpen via aria-expanded", () => {
    const { rerender, props } = renderNavBar();
    const btn = screen.getByRole("button", { name: "Règles" });
    expect(btn).toHaveAttribute("aria-haspopup", "dialog");
    expect(btn).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(btn);
    expect(props.onOpenRules).toHaveBeenCalledTimes(1);
    rerender(<NavBar {...props} rulesOpen />);
    expect(btn).toHaveAttribute("aria-expanded", "true");
  });
});

describe("WarningBanner", () => {
  it("renders nothing when warnings is empty", () => {
    const { container } = render(<WarningBanner warnings={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders each warning with its path and French catalog text", () => {
    const warnings: ValidationWarning[] = [
      { path: "faerun/npcs/bad.json", code: "notAFile", params: {} },
      {
        path: "eberron/npcs/npc.json",
        code: "tooSmall",
        params: { field: "woundThreshold" },
      },
      { path: "music.json", code: "brandNewCode", params: {} },
    ];
    render(<WarningBanner warnings={warnings} />);
    const region = screen.getByRole("region", { name: "Data warnings" });
    const items = within(region)
      .getAllByRole("listitem")
      .map((e) => e.textContent);
    expect(items).toEqual([
      "faerun/npcs/bad.json: Ce n'est pas un fichier",
      "eberron/npcs/npc.json: Valeur trop petite dans « woundThreshold »",
      "music.json: Erreur inconnue (brandNewCode)",
    ]);
  });
});
