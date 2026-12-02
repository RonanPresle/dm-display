import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ALL_WORLDS, NavBar, type NavBarProps, type ScreenTab } from "./NavBar";
import { WarningBanner } from "./WarningBanner";

function renderNavBar(overrides: Partial<NavBarProps> = {}) {
  const props: NavBarProps = {
    activeTab: "npcs",
    onTabChange: vi.fn<(tab: ScreenTab) => void>(),
    worlds: ["faerun", "eberron"].map((name) => ({ name, hasScenario: false })),
    selectedWorld: ALL_WORLDS,
    onWorldChange: vi.fn<(world: string) => void>(),
    onRefresh: vi.fn<() => void>(),
    isLoading: false,
    ...overrides,
  };
  return { ...render(<NavBar {...props} />), props };
}

describe("NavBar", () => {
  it("renders the DM Display heading in the header", () => {
    renderNavBar();
    expect(screen.getByRole("heading", { name: "DM Display" })).toBeVisible();
  });

  it("renders screen tabs with accurate aria-selected state", () => {
    renderNavBar({ activeTab: "combat" });
    expect(screen.getByRole("tablist", { name: "Screens" })).toBeVisible();
    const tabs = screen
      .getAllByRole("tab")
      .map((el) => `${el.textContent}:${el.getAttribute("aria-selected")}`);
    expect(tabs).toEqual([
      "NPCs:false",
      "Combat:true",
      "Scenario:false",
      "Talents:false",
    ]);
  });

  it("invokes onTabChange when a screen tab is clicked", () => {
    const { props } = renderNavBar({ activeTab: "npcs" });
    fireEvent.click(screen.getByRole("tab", { name: "Scenario" }));
    expect(props.onTabChange).toHaveBeenCalledWith("scenario");
    fireEvent.click(screen.getByRole("tab", { name: "Talents" }));
    expect(props.onTabChange).toHaveBeenCalledWith("talents");
  });

  it("renders All worlds and discovered worlds in the world filter", () => {
    renderNavBar();
    const select = screen.getByRole("combobox", { name: "World filter" });
    const opts = screen
      .getAllByRole<HTMLOptionElement>("option")
      .map((o) => `${o.value}=${o.textContent}`);
    expect(select).toHaveValue(ALL_WORLDS);
    expect(opts).toEqual(["=All worlds", "faerun=faerun", "eberron=eberron"]);
  });

  it("invokes onWorldChange when selecting a world", () => {
    const { props } = renderNavBar();
    fireEvent.change(screen.getByRole("combobox", { name: "World filter" }), {
      target: { value: "faerun" },
    });
    expect(props.onWorldChange).toHaveBeenCalledWith("faerun");
  });

  it("invokes onRefresh when the Refresh button is clicked", () => {
    const { props } = renderNavBar();
    fireEvent.click(screen.getByRole("button", { name: "Refresh" }));
    expect(props.onRefresh).toHaveBeenCalledTimes(1);
  });

  it("disables Refresh button with aria-busy while loading", () => {
    renderNavBar({ isLoading: true });
    const btn = screen.getByRole("button", { name: "Refresh" });
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute("aria-busy", "true");
  });

  it("shows a count badge on the Combat tab only when combatCount > 0", () => {
    const { rerender, props } = renderNavBar({ combatCount: 0 });
    expect(screen.getByRole("tab", { name: "Combat" })).toHaveTextContent(
      /^Combat$/,
    );
    rerender(<NavBar {...props} combatCount={3} />);
    expect(screen.getByRole("tab", { name: /Combat/ })).toHaveTextContent(
      "Combat3",
    );
  });

  it("renders a Rules button when onOpenRules is provided and invokes it on click", () => {
    const { rerender, props } = renderNavBar();
    expect(screen.queryByRole("button", { name: "Rules" })).toBeNull();
    const onOpenRules = vi.fn<() => void>();
    rerender(<NavBar {...props} onOpenRules={onOpenRules} />);
    const btn = screen.getByRole("button", { name: "Rules" });
    expect(btn).toHaveAttribute("aria-haspopup", "dialog");
    fireEvent.click(btn);
    expect(onOpenRules).toHaveBeenCalledTimes(1);
  });

  it("reflects rulesOpen via aria-expanded on the Rules button", () => {
    const onOpenRules = vi.fn<() => void>();
    const { rerender, props } = renderNavBar({ onOpenRules });
    const btn = screen.getByRole("button", { name: "Rules" });
    expect(btn).toHaveAttribute("aria-expanded", "false");
    rerender(<NavBar {...props} onOpenRules={onOpenRules} rulesOpen />);
    expect(btn).toHaveAttribute("aria-expanded", "true");
    rerender(<NavBar {...props} onOpenRules={onOpenRules} rulesOpen={false} />);
    expect(btn).toHaveAttribute("aria-expanded", "false");
  });
});

describe("WarningBanner", () => {
  it("renders nothing when warnings is empty", () => {
    const { container } = render(<WarningBanner warnings={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders each warning with world, filename, and message", () => {
    const warnings = [
      { world: "faerun", filename: "bad.json", message: "Invalid JSON" },
      { world: "eberron", filename: "npc.json", message: "Missing name" },
    ];
    render(<WarningBanner warnings={warnings} />);
    const region = screen.getByRole("region", { name: "Data warnings" });
    const items = within(region)
      .getAllByRole("listitem")
      .map((e) => e.textContent);
    expect(items).toEqual([
      "faerun/bad.json: Invalid JSON",
      "eberron/npc.json: Missing name",
    ]);
  });
});
