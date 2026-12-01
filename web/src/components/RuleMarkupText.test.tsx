import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RuleMarkupText } from "./RuleMarkupText";

describe("RuleMarkupText", () => {
  it("renders plain text untouched", () => {
    const { container } = render(<RuleMarkupText text="Deal 3 damage." />);
    expect(container).toHaveTextContent("Deal 3 damage.");
  });
});
