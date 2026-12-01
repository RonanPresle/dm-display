import type { SharedRules } from "@dm-display/shared";
import { fireEvent as fe, render, screen as q } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RulesDrawer } from "./RulesDrawer";
const mk = (type: string, label: string, ...es: [string, string][]) => ({
  type,
  label,
  entries: es.map(([n, d], i) => ({ id: `r${i}`, name: n, description: d })),
});
const Q = mk("quality", "Qualities", ["Pierce", "Soak"], ["Burn", "Fire"]);
const S = mk("state", "States", ["Stunned", "No **hit** <script>x</script>"]);
const R: SharedRules = { state: S, quality: Q };
const ALL = ["Burn", "Pierce", "Stunned"];
const fn = () => vi.fn<() => void>();
const ui = (r = R, f = fn()) => render(<RulesDrawer rules={r} onClose={f} />);
const by = (r: string, name: string) => q.getByRole(r, { name });
const dlg = () => by("dialog", "Rules reference");
const btn = (n: string) => by("button", n);
const box = () => by("searchbox", "Search rules");
const hs = () => q.queryAllByRole("heading", { level: 3 });
const eq = (xs: string[]) => expect(hs().map((h) => h.textContent)).toEqual(xs);
const clk = (n: string, xs?: string[]) => {
  fe.click(btn(n));
  if (xs) eq(xs);
};
const find = (value: string, xs: string[]) => {
  fe.change(box(), { target: { value } });
  eq(xs);
};
const on = (n: string, v = "true") =>
  expect(btn(n)).toHaveAttribute("aria-pressed", v);
describe("RulesDrawer", () => {
  it("renders sorted rules, safe markdown, and manages focus", () => {
    render(<button type="button">Go</button>);
    btn("Go").focus();
    const { unmount } = ui();
    expect(box()).toHaveFocus();
    expect(dlg()).toHaveAttribute("aria-modal", "true");
    eq(ALL);
    expect(dlg().querySelector("strong")).toHaveTextContent("hit");
    expect(dlg().querySelector("script")).toBeNull();
    for (const t of ["<script>x</script>", "Qualities", "States"])
      expect(dlg()).toHaveTextContent(t);
    unmount();
    expect(btn("Go")).toHaveFocus();
  });
  it("shows empty state and focuses dialog when no rules exist", () => {
    ui({});
    expect(dlg()).toHaveFocus();
    expect(dlg()).toHaveTextContent(
      "No rules found in DATA_DIR/rules. Add a <type>.json file and click Refresh.",
    );
  });
  it("filters by rule-type pill, searches, resets, and falls back on refresh", () => {
    const { rerender } = ui();
    expect(by("group", "Filter by rule type")).toContainElement(btn("States"));
    expect(q.queryByRole("button", { name: "Clear search" })).toBeNull();
    on("All");
    find("PIER", ["Pierce"]);
    find("FIRE", ["Burn"]);
    expect(btn("Clear search")).toHaveTextContent("Clear");
    clk("Clear search", ALL);
    expect(box()).toHaveValue("");
    clk("Qualities", ["Burn", "Pierce"]);
    clk("States", ["Stunned"]);
    on("States");
    on("All", "false");
    find("pierce", []);
    expect(dlg()).toHaveTextContent("No rules match the current filter.");
    clk("Clear filters", ALL);
    on("All");
    expect(box()).toHaveValue("");
    clk("States", ["Stunned"]);
    rerender(<RulesDrawer rules={{ quality: Q }} onClose={fn()} />);
    on("All");
    eq(["Burn", "Pierce"]);
  });
  it.each([
    ["close button", () => clk("Close rules")],
    ["backdrop click", () => fe.click(dlg())],
    ["Escape key", () => fe.keyDown(window, { key: "Escape" })],
  ])("dismisses via %s only", (_via, close) => {
    const onClose = fn();
    ui(R, onClose);
    fe.click(by("heading", "Rules"));
    fe.keyDown(window, { key: "Enter" });
    expect(onClose).not.toHaveBeenCalled();
    close();
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
