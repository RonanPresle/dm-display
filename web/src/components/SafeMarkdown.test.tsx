import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SafeMarkdown } from "./SafeMarkdown";

describe("SafeMarkdown", () => {
  it("escapes raw HTML tags as literal text without creating script or img elements", () => {
    const html =
      '<script>alert(1)</script>\n\n<img src="x" onerror="alert(1)" />';
    const { container } = render(<SafeMarkdown content={html} />);
    expect(container.querySelector("script")).toBeNull();
    expect(container.querySelector("img")).toBeNull();
    expect(container).toHaveTextContent("<script>alert(1)</script>");
    expect(container).toHaveTextContent('<img src="x" onerror="alert(1)" />');
  });
});
