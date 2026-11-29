import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ALL_WORLDS, NavBar, type NavBarProps, type ScreenTab } from "./NavBar";
import { WarningBanner } from "./WarningBanner";

function renderNavBar(overrides: Partial<NavBarProps> = {}) {
  const props: NavBarProps = {
    activeTab: "npcs",
    onTabChange: vi.fn<(tab: ScreenTab) => void>(),
    worlds: [
      { name: "faerun", hasScenario: true },
      { name: "eberron", hasScenario: false },
    ],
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
      .map((el) => [el.textContent, el.getAttribute("aria-selected")]);
    expect(tabs).toEqual([
      ["NPCs", "false"],
      ["Combat", "true"],
      ["Scenario", "false"],
    ]);
  });

  it("invokes onTabChange when a screen tab is clicked", () => {
    const { props } = renderNavBar({ activeTab: "npcs" });
    fireEvent.click(screen.getByRole("tab", { name: "Scenario" }));
    expect(props.onTabChange).toHaveBeenCalledWith("scenario");
  });

  it("renders All worlds and discovered worlds in the world filter", () => {
    renderNavBar();
    const select = screen.getByRole("combobox", { name: "World filter" });
    const opts = Array.from(select.querySelectorAll("option")).map((o) => [
      o.value,
      o.textContent,
    ]);
    expect(select).toHaveValue(ALL_WORLDS);
    expect(opts).toEqual([
      [ALL_WORLDS, "All worlds"],
      ["faerun", "faerun"],
      ["eberron", "eberron"],
    ]);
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
});

describe("WarningBanner", () => {
  it("renders nothing when warnings is empty", () => {
    const { container } = render(<WarningBanner warnings={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders each warning with world, filename, and message", () => {
    render(
      <WarningBanner
        warnings={[
          { world: "faerun", filename: "bad.json", message: "Invalid JSON" },
          { world: "eberron", filename: "npc.json", message: "Missing name" },
        ]}
      />,
    );
    const region = screen.getByRole("region", { name: "Data warnings" });
    expect(region).toHaveTextContent("faerun");
    expect(region).toHaveTextContent("bad.json");
    expect(region).toHaveTextContent("Invalid JSON");
    expect(region).toHaveTextContent("eberron");
    expect(region).toHaveTextContent("npc.json");
    expect(region).toHaveTextContent("Missing name");
  });
});
