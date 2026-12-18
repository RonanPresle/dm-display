import { fireEvent, render, screen } from "@testing-library/react";
import { Plus } from "lucide-react";
import { describe, expect, it, vi } from "vitest";
import { Button } from "./Button";

describe("Button", () => {
  it.each([
    [
      "primary",
      [
        "border-accent",
        "text-accent",
        "hover:bg-accent/12",
        "active:bg-accent/22",
      ],
    ],
    ["secondary", ["border-divider", "hover:bg-text/7", "active:bg-text/14"]],
    ["ghost", ["text-accent", "hover:bg-accent/10", "active:bg-accent/18"]],
    ["icon", ["size-9", "p-0", "border-divider"]],
  ] as const)("styles the %s variant", (variant, classes) => {
    render(<Button variant={variant}>Go</Button>);
    const button = screen.getByRole("button", { name: "Go" });
    expect(button).toHaveClass(
      ...classes,
      "focus-visible:outline-accent",
      "disabled:opacity-45",
    );
  });

  // border-transparent sorts after border-accent / border-divider in the
  // stylesheet, so carrying both would hide the border.
  it.each(["primary", "secondary", "icon"] as const)(
    "keeps the %s border visible",
    (variant) => {
      render(<Button variant={variant}>Go</Button>);
      expect(screen.getByRole("button", { name: "Go" })).not.toHaveClass(
        "border-transparent",
      );
    },
  );

  // Without the merge, the variant's padding and BASE's size stay on the
  // button, and whichever the stylesheet emits last wins.
  it("lets a caller's className replace the variant's padding and size", () => {
    render(
      <Button variant="primary" className="px-2.5 py-1 text-[13px]">
        Go
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Go" });
    expect(button).toHaveClass("px-2.5", "py-1", "text-[13px]", "text-accent");
    for (const replaced of [
      "px-[calc(var(--space-3)*1.2)]",
      "py-(--space-2)",
      "text-[14px]",
    ])
      expect(button).not.toHaveClass(replaced);
  });

  it("defaults to type=button and forwards native props", () => {
    const onClick = vi.fn<() => void>();
    const { rerender } = render(
      <Button variant="primary" aria-describedby="hint" onClick={onClick}>
        Save
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Save" });
    expect(button).toHaveAttribute("type", "button");
    expect(button).toHaveAttribute("aria-describedby", "hint");
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();

    rerender(
      <Button variant="primary" type="submit" disabled onClick={onClick}>
        Save
      </Button>,
    );
    expect(button).toHaveAttribute("type", "submit");
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("renders a decorative icon, named by aria-label when icon-only", () => {
    render(<Button variant="icon" icon={Plus} aria-label="Add NPC" />);
    const button = screen.getByRole("button", { name: "Add NPC" });
    expect(button.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it.each(["light", "dark"])("renders under data-theme=%s", (theme) => {
    render(
      <div data-theme={theme}>
        <Button variant="primary" icon={Plus}>
          Add
        </Button>
      </div>,
    );
    expect(
      screen.getByRole("button", { name: "Add" }).closest("[data-theme]"),
    ).toHaveAttribute("data-theme", theme);
  });
});
