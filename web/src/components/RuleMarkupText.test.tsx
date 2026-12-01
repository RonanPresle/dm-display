import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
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

  it("opens popover on hover with title, type badge, and safe markdown", () => {
    render(
      <RuleMarkupText
        text="Applies [[quality:pierce|Pierce 2]]."
        ruleLookup={LOOKUP}
      />,
    );
    const trigger = screen.getByRole("button", { name: "Pierce 2" });
    fireEvent.mouseEnter(trigger);
    const dialog = screen.getByRole("dialog", { name: "Pierce" });
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(dialog).toHaveAttribute("data-pinned", "false");
    expect(dialog).toHaveTextContent("Pierce");
    expect(dialog).toHaveTextContent("Weapon Qualities");
    expect(dialog.querySelector("strong")).toHaveTextContent("soak");
    expect(dialog.querySelector("script")).toBeNull();
    expect(dialog).toHaveTextContent("<script>alert(1)</script>");
  });

  it("closes unpinned popover on mouseleave", () => {
    render(<RuleMarkupText text="[[quality:pierce]]" ruleLookup={LOOKUP} />);
    const trigger = screen.getByRole("button", { name: "Pierce" });
    fireEvent.mouseEnter(trigger);
    expect(screen.getByRole("dialog", { name: "Pierce" })).toBeInTheDocument();
    fireEvent.mouseLeave(trigger);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("opens popover on focus and closes on blur when unpinned", async () => {
    render(<RuleMarkupText text="[[quality:pierce]]" ruleLookup={LOOKUP} />);
    const trigger = screen.getByRole("button", { name: "Pierce" });
    fireEvent.focus(trigger);
    expect(screen.getByRole("dialog", { name: "Pierce" })).toBeInTheDocument();
    fireEvent.blur(trigger);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("pins popover on click without bubbling so mouseleave keeps it open", () => {
    const onParentClick = vi.fn();
    render(
      <div onClick={onParentClick}>
        <RuleMarkupText text="[[quality:pierce]]" ruleLookup={LOOKUP} />
      </div>,
    );
    const trigger = screen.getByRole("button", { name: "Pierce" });
    fireEvent.mouseEnter(trigger);
    fireEvent.click(trigger);
    expect(onParentClick).not.toHaveBeenCalled();
    expect(trigger).toHaveAttribute("aria-pressed", "true");
    fireEvent.mouseLeave(trigger);
    expect(screen.getByRole("dialog", { name: "Pierce" })).toHaveAttribute(
      "data-pinned",
      "true",
    );
  });

  it("unpins and closes popover when trigger is clicked again", () => {
    render(<RuleMarkupText text="[[quality:pierce]]" ruleLookup={LOOKUP} />);
    const trigger = screen.getByRole("button", { name: "Pierce" });
    fireEvent.mouseEnter(trigger);
    fireEvent.click(trigger);
    fireEvent.click(trigger);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(trigger).toHaveAttribute("aria-pressed", "false");
  });

  it("dismisses pinned popover on Escape key", () => {
    render(<RuleMarkupText text="[[quality:pierce]]" ruleLookup={LOOKUP} />);
    const trigger = screen.getByRole("button", { name: "Pierce" });
    fireEvent.click(trigger);
    expect(screen.getByRole("dialog", { name: "Pierce" })).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(trigger).toHaveAttribute("aria-pressed", "false");
  });

  it("dismisses pinned popover on outside click", () => {
    render(<RuleMarkupText text="[[quality:pierce]]" ruleLookup={LOOKUP} />);
    const trigger = screen.getByRole("button", { name: "Pierce" });
    fireEvent.click(trigger);
    expect(screen.getByRole("dialog", { name: "Pierce" })).toBeInTheDocument();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(trigger).toHaveAttribute("aria-pressed", "false");
  });

  it("closes and unpins popover via close button without bubbling", () => {
    const onParentClick = vi.fn();
    render(
      <div onClick={onParentClick}>
        <RuleMarkupText text="[[quality:pierce]]" ruleLookup={LOOKUP} />
      </div>,
    );
    const trigger = screen.getByRole("button", { name: "Pierce" });
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole("button", { name: "Close rule" }));
    expect(onParentClick).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(trigger).toHaveAttribute("aria-pressed", "false");
  });
});
