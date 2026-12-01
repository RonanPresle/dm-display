import type { SharedRules } from "@dm-display/shared";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RulesDrawer } from "./RulesDrawer";

const RULES: SharedRules = {
  state: {
    type: "state",
    label: "States",
    entries: [
      {
        id: "stunned",
        name: "Stunned",
        description: "Cannot take **actions**.\n\n<script>alert(1)</script>",
      },
    ],
  },
  quality: {
    type: "quality",
    label: "Qualities",
    entries: [
      { id: "pierce", name: "Pierce", description: "Ignores soak." },
      { id: "burn", name: "Burn", description: "Deals fire damage." },
    ],
  },
};

const spy = () => vi.fn<() => void>();
const dlg = () => screen.getByRole("dialog", { name: "Rules reference" });
const ruleNames = () =>
  within(dlg())
    .queryAllByRole("heading", { level: 3 })
    .map((h) => h.textContent);

describe("RulesDrawer", () => {
  it("renders all rules sorted by category and name with safe markdown", () => {
    render(<RulesDrawer rules={RULES} onClose={spy()} />);
    const d = dlg();
    expect(d).toHaveAttribute("aria-modal", "true");
    expect(ruleNames()).toEqual(["Burn", "Pierce", "Stunned"]);
    expect(d.querySelector("strong")).toHaveTextContent("actions");
    expect(d.querySelector("script")).toBeNull();
    expect(d).toHaveTextContent("<script>alert(1)</script>");
    expect(d).toHaveTextContent("Qualities");
    expect(d).toHaveTextContent("States");
  });

  it("shows empty state when no rules exist", () => {
    render(<RulesDrawer rules={{}} onClose={spy()} />);
    expect(dlg()).toHaveTextContent(
      "No rules found in DATA_DIR/rules. Add a <type>.json file and click Refresh.",
    );
  });

  it("filters rules by rule-type pill", () => {
    render(<RulesDrawer rules={RULES} onClose={spy()} />);
    const group = within(dlg()).getByRole("group", {
      name: "Filter by rule type",
    });
    const pill = (name: string) => within(group).getByRole("button", { name });
    expect(pill("All")).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(pill("States"));
    expect(pill("States")).toHaveAttribute("aria-pressed", "true");
    expect(pill("All")).toHaveAttribute("aria-pressed", "false");
    expect(ruleNames()).toEqual(["Stunned"]);
    fireEvent.click(pill("Qualities"));
    expect(ruleNames()).toEqual(["Burn", "Pierce"]);
    fireEvent.click(pill("All"));
    expect(ruleNames()).toEqual(["Burn", "Pierce", "Stunned"]);
  });

  it("falls back to All when the selected category disappears on refresh", () => {
    const { rerender } = render(<RulesDrawer rules={RULES} onClose={spy()} />);
    fireEvent.click(screen.getByRole("button", { name: "States" }));
    expect(ruleNames()).toEqual(["Stunned"]);
    rerender(
      <RulesDrawer rules={{ quality: RULES.quality! }} onClose={spy()} />,
    );
    expect(screen.getByRole("button", { name: "All" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(ruleNames()).toEqual(["Burn", "Pierce"]);
  });

  it("filters rules case-insensitively by name or description", () => {
    render(<RulesDrawer rules={RULES} onClose={spy()} />);
    const input = screen.getByRole("searchbox", { name: "Search rules" });
    fireEvent.change(input, { target: { value: "PIER" } });
    expect(ruleNames()).toEqual(["Pierce"]);
    fireEvent.change(input, { target: { value: "FIRE" } });
    expect(ruleNames()).toEqual(["Burn"]);
  });

  it("shows and applies the Clear search button when query is non-empty", () => {
    render(<RulesDrawer rules={RULES} onClose={spy()} />);
    expect(screen.queryByRole("button", { name: "Clear search" })).toBeNull();
    const input = screen.getByRole("searchbox", { name: "Search rules" });
    fireEvent.change(input, { target: { value: "burn" } });
    const clear = screen.getByRole("button", { name: "Clear search" });
    expect(clear).toHaveTextContent("Clear");
    fireEvent.click(clear);
    expect(input).toHaveValue("");
    expect(ruleNames()).toEqual(["Burn", "Pierce", "Stunned"]);
  });

  it("shows no-match state and resets filters on Clear filters", () => {
    render(<RulesDrawer rules={RULES} onClose={spy()} />);
    fireEvent.click(screen.getByRole("button", { name: "States" }));
    fireEvent.change(screen.getByRole("searchbox", { name: "Search rules" }), {
      target: { value: "pierce" },
    });
    expect(dlg()).toHaveTextContent("No rules match the current filter.");
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(screen.getByRole("button", { name: "All" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("searchbox", { name: "Search rules" })).toHaveValue(
      "",
    );
    expect(ruleNames()).toEqual(["Burn", "Pierce", "Stunned"]);
  });

  it("closes when clicking the Close rules button", () => {
    const onClose = spy();
    render(<RulesDrawer rules={RULES} onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: "Close rules" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes on backdrop click but not when clicking inside the panel", () => {
    const onClose = spy();
    render(<RulesDrawer rules={RULES} onClose={onClose} />);
    fireEvent.click(screen.getByRole("heading", { name: "Rules" }));
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(dlg());
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes on Escape key press and ignores other keys", () => {
    const onClose = spy();
    render(<RulesDrawer rules={RULES} onClose={onClose} />);
    fireEvent.keyDown(window, { key: "Enter" });
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("focuses the search input on mount and restores focus on unmount", () => {
    render(<button type="button">Trigger</button>);
    const trigger = screen.getByRole("button", { name: "Trigger" });
    trigger.focus();
    const { unmount } = render(<RulesDrawer rules={RULES} onClose={spy()} />);
    expect(
      screen.getByRole("searchbox", { name: "Search rules" }),
    ).toHaveFocus();
    unmount();
    expect(trigger).toHaveFocus();
  });

  it("focuses the dialog on mount when no rules exist", () => {
    render(<RulesDrawer rules={{}} onClose={spy()} />);
    expect(dlg()).toHaveFocus();
  });
});
