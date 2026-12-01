import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RuleMarkupText } from "./RuleMarkupText";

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
});
