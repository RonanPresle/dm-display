import type { SharedRules } from "@dm-display/shared";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RulesDrawer } from "./RulesDrawer";

const category = (type: string, label: string, items: [string, string][]) => ({
  type,
  label,
  entries: items.map(([name, description], i) => ({
    id: `r${i}`,
    name,
    description,
  })),
});
const QUALITIES = category("quality", "Qualities", [
  ["Pierce", "Ignores soak"],
  ["Burn", "Fire damage"],
]);
const STATES = category("state", "States", [
  ["Stunned", "No **hit** <script>x</script>"],
]);
const RULES: SharedRules = { state: STATES, quality: QUALITIES };

const renderDrawer = (rules = RULES, onClose = vi.fn<() => void>()) =>
  render(<RulesDrawer rules={rules} onClose={onClose} />);
const dialog = () => screen.getByRole("dialog", { name: "Rules reference" });
const button = (name: string) => screen.getByRole("button", { name });
const searchBox = () => screen.getByRole("searchbox", { name: "Search rules" });
const ruleTitles = () =>
  screen.queryAllByRole("heading", { level: 3 }).map((el) => el.textContent);

describe("RulesDrawer", () => {
  it("renders sorted rules, safe markdown, and focuses search on mount", () => {
    render(<button type="button">Open</button>);
    button("Open").focus();
    const { unmount } = renderDrawer();
    expect(searchBox()).toHaveFocus();
    expect(searchBox()).toHaveAttribute(
      "placeholder",
      "Search rules by name or description…",
    );
    expect(dialog()).toHaveAttribute("aria-modal", "true");
    expect(ruleTitles()).toEqual(["Burn", "Pierce", "Stunned"]);
    expect(dialog().querySelector("strong")).toHaveTextContent("hit");
    expect(dialog().querySelector("script")).toBeNull();
    expect(dialog()).toHaveTextContent("<script>x</script>");
    expect(dialog()).toHaveTextContent("Qualities");
    expect(dialog()).toHaveTextContent("States");
    unmount();
    expect(button("Open")).toHaveFocus();
  });

  it("shows empty state when no rules exist", () => {
    renderDrawer({});
    expect(dialog()).toHaveFocus();
    expect(dialog()).toHaveTextContent("No rules found in DATA_DIR/rules.");
  });

  it.each([
    ["close button", () => fireEvent.click(button("Close rules"))],
    ["backdrop click", () => fireEvent.click(dialog())],
    ["Escape key", () => fireEvent.keyDown(window, { key: "Escape" })],
  ])("dismisses via %s only", (_via, close) => {
    const onClose = vi.fn<() => void>();
    renderDrawer(RULES, onClose);
    fireEvent.click(screen.getByRole("heading", { name: "Rules" }));
    fireEvent.keyDown(window, { key: "Enter" });
    expect(onClose).not.toHaveBeenCalled();
    close();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("filters rules live by name and description case-insensitively", () => {
    renderDrawer();
    fireEvent.change(searchBox(), { target: { value: "  PIER " } });
    expect(ruleTitles()).toEqual(["Pierce"]);
    fireEvent.change(searchBox(), { target: { value: "FIRE" } });
    expect(ruleTitles()).toEqual(["Burn"]);
    fireEvent.change(searchBox(), { target: { value: "" } });
    expect(ruleTitles()).toEqual(["Burn", "Pierce", "Stunned"]);
  });

  it("shows Clear search button while query is non-empty and resets search", () => {
    renderDrawer();
    expect(
      screen.queryByRole("button", { name: "Clear search" }),
    ).not.toBeInTheDocument();
    fireEvent.change(searchBox(), { target: { value: "fire" } });
    expect(button("Clear search")).toHaveTextContent("Clear");
    fireEvent.click(button("Clear search"));
    expect(searchBox()).toHaveValue("");
    expect(ruleTitles()).toEqual(["Burn", "Pierce", "Stunned"]);
    expect(
      screen.queryByRole("button", { name: "Clear search" }),
    ).not.toBeInTheDocument();
  });

  it("filters rules by type pill and tracks aria-pressed state", () => {
    renderDrawer();
    const filterGroup = screen.getByRole("group", {
      name: "Filter by rule type",
    });
    expect(filterGroup).toBeInTheDocument();
    expect(button("All")).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(button("Qualities"));
    expect(button("All")).toHaveAttribute("aria-pressed", "false");
    expect(button("Qualities")).toHaveAttribute("aria-pressed", "true");
    expect(ruleTitles()).toEqual(["Burn", "Pierce"]);
    fireEvent.click(button("States"));
    expect(ruleTitles()).toEqual(["Stunned"]);
    fireEvent.click(button("All"));
    expect(button("All")).toHaveAttribute("aria-pressed", "true");
    expect(ruleTitles()).toEqual(["Burn", "Pierce", "Stunned"]);
  });

  it("shows no-match state when filters exclude all rules and resets via Clear filters", () => {
    renderDrawer();
    fireEvent.click(button("States"));
    fireEvent.change(searchBox(), { target: { value: "fire" } });
    expect(ruleTitles()).toEqual([]);
    expect(dialog()).toHaveTextContent("No rules match the current filter.");
    fireEvent.click(button("Clear filters"));
    expect(button("All")).toHaveAttribute("aria-pressed", "true");
    expect(searchBox()).toHaveValue("");
    expect(ruleTitles()).toEqual(["Burn", "Pierce", "Stunned"]);
  });

  it("falls back to All when selected category disappears on refresh", () => {
    const onClose = vi.fn<() => void>();
    const { rerender } = renderDrawer(RULES, onClose);
    fireEvent.click(button("Qualities"));
    expect(ruleTitles()).toEqual(["Burn", "Pierce"]);
    rerender(<RulesDrawer rules={{ state: STATES }} onClose={onClose} />);
    expect(button("All")).toHaveAttribute("aria-pressed", "true");
    expect(ruleTitles()).toEqual(["Stunned"]);
  });

  it("supports a category with type slug 'all' without colliding with All pill", () => {
    const allCat = category("all", "All-purpose", [["Shared", "Common rule"]]);
    renderDrawer({ all: allCat, state: STATES });
    expect(button("All")).toHaveAttribute("aria-pressed", "true");
    expect(button("All-purpose")).toHaveAttribute("aria-pressed", "false");
    expect(ruleTitles()).toEqual(["Shared", "Stunned"]);
    fireEvent.click(button("All-purpose"));
    expect(button("All")).toHaveAttribute("aria-pressed", "false");
    expect(button("All-purpose")).toHaveAttribute("aria-pressed", "true");
    expect(ruleTitles()).toEqual(["Shared"]);
    fireEvent.click(button("All"));
    expect(button("All")).toHaveAttribute("aria-pressed", "true");
    expect(button("All-purpose")).toHaveAttribute("aria-pressed", "false");
    expect(ruleTitles()).toEqual(["Shared", "Stunned"]);
  });
});
