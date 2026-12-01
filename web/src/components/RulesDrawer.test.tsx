import type { SharedRules } from "@dm-display/shared";
import { render, screen, within } from "@testing-library/react";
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

describe("RulesDrawer", () => {
  it("renders all rules sorted by category and name with safe markdown", () => {
    render(<RulesDrawer rules={RULES} onClose={spy()} />);
    const d = dlg();
    expect(d).toHaveAttribute("aria-modal", "true");
    const names = within(d)
      .getAllByRole("heading", { level: 3 })
      .map((h) => h.textContent);
    expect(names).toEqual(["Burn", "Pierce", "Stunned"]);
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
});
