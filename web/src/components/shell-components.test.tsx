import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ALL_WORLDS, NavBar, type NavBarProps } from "./NavBar";

function renderNavBar(overrides: Partial<NavBarProps> = {}) {
  const props: NavBarProps = {
    activeTab: "npcs",
    onTabChange: vi.fn(),
    worlds: [
      { name: "faerun", hasScenario: true },
      { name: "eberron", hasScenario: false },
    ],
    selectedWorld: ALL_WORLDS,
    onWorldChange: vi.fn(),
    onRefresh: vi.fn(),
    isLoading: false,
    ...overrides,
  };
  return { ...render(<NavBar {...props} />), props };
}

describe("NavBar", () => {
  it("renders the DM Display heading in the header", () => {
    renderNavBar();

    expect(
      screen.getByRole("heading", { name: "DM Display" }),
    ).toBeInTheDocument();
  });

  it("renders screen tabs with accurate aria-selected state", () => {
    renderNavBar({ activeTab: "combat" });

    expect(
      screen.getByRole("tablist", { name: "Screens" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "NPCs" })).toHaveAttribute(
      "aria-selected",
      "false",
    );
    expect(screen.getByRole("tab", { name: "Combat" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("tab", { name: "Scenario" })).toHaveAttribute(
      "aria-selected",
      "false",
    );
  });

  it("invokes onTabChange when a screen tab is clicked", () => {
    const { props } = renderNavBar({ activeTab: "npcs" });

    fireEvent.click(screen.getByRole("tab", { name: "Scenario" }));

    expect(props.onTabChange).toHaveBeenCalledWith("scenario");
  });

  it("renders All worlds and discovered worlds in the world filter", () => {
    renderNavBar();

    const select = screen.getByRole("combobox", { name: "World filter" });
    const options = Array.from(select.querySelectorAll("option")).map((o) => [
      o.value,
      o.textContent,
    ]);

    expect(select).toHaveValue(ALL_WORLDS);
    expect(options).toEqual([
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

    const refreshButton = screen.getByRole("button", { name: "Refresh" });
    expect(refreshButton).toBeDisabled();
    expect(refreshButton).toHaveAttribute("aria-busy", "true");
  });
});
