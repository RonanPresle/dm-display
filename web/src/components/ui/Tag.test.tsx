import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Tag } from "./Tag";

describe("Tag", () => {
  it.each([
    ["neutral", ["bg-neutral-100", "text-neutral-800"]],
    ["outline", ["border", "border-accent", "text-accent"]],
    ["accent", ["bg-accent-100", "text-accent-800"]],
  ] as const)("styles the %s variant with theme tokens", (variant, classes) => {
    render(<Tag variant={variant}>Label</Tag>);
    expect(screen.getByText("Label")).toHaveClass(
      "inline-flex",
      "text-[11px]",
      ...classes,
    );
  });

  it.each(["light", "dark"])("renders under data-theme=%s", (theme) => {
    render(
      <div data-theme={theme}>
        <Tag variant="neutral">Label</Tag>
      </div>,
    );
    expect(screen.getByText("Label").closest("[data-theme]")).toHaveAttribute(
      "data-theme",
      theme,
    );
  });
});
