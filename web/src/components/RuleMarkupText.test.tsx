import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createRuleLookup } from "../utils/ruleLookup";
import { RuleMarkupText } from "./RuleMarkupText";

const LOOKUP = createRuleLookup({
  quality: {
    type: "quality",
    label: "Weapon Qualities",
    entries: [
      {
        id: "pierce",
        name: "Pierce",
        description: "Ignores **soak**.\n\n<script>alert(1)</script>",
      },
    ],
  },
});

describe("RuleMarkupText", () => {
  it("renders plain text untouched", () => {
    const { container } = render(<RuleMarkupText text="Deal 3 damage." />);
    expect(container).toHaveTextContent("Deal 3 damage.");
  });

  it("degrades unresolved tokens to display or id without brackets or buttons", () => {
    const { container } = render(
      <RuleMarkupText text="Has [[quality:missing]] and [[quality:gone|Burn 2]]." />,
    );
    expect(container).toHaveTextContent("Has missing and Burn 2.");
    expect(container.textContent).not.toContain("[[");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("renders resolved token as an interactive button using the rule name", () => {
    render(<RuleMarkupText text="Applies [[quality:pierce]]." ruleLookup={LOOKUP} />);
    const trigger = screen.getByRole("button", { name: "Pierce" });
    expect(trigger).toHaveAttribute("type", "button");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveAttribute("aria-pressed", "false");
    expect(trigger).toHaveClass("underline", "decoration-dotted");
  });

  it("renders custom display label for resolved token", () => {
    render(
      <RuleMarkupText
        text="Applies [[quality:pierce|Pierce 2]]."
        ruleLookup={LOOKUP}
      />,
    );
    expect(screen.getByRole("button", { name: "Pierce 2" })).toBeInTheDocument();
  });
});
