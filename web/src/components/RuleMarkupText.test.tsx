import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { createRuleLookup } from "../utils/ruleLookup";
import { RuleMarkupText } from "./RuleMarkupText";

const DESC = "Ignores **soak**.\n\n<script>alert(1)</script>";
const ENTRY = { id: "pierce", name: "Pierce", description: DESC };
const q = { type: "quality", label: "Weapon Qualities", entries: [ENTRY] };
const LOOKUP = createRuleLookup({ quality: q });
const mount = (text = "[[quality:pierce]]", onClick?: () => void) =>
  render(
    <span role="presentation" onClick={onClick}>
      <RuleMarkupText text={text} ruleLookup={LOOKUP} />
    </span>,
  );
const btn = (name = "Pierce") => screen.getByRole("button", { name });
const dlg = () => screen.getByRole("dialog", { name: "Pierce" });
const pin = (fn = vi.fn<() => void>()) => {
  mount("[[quality:pierce]]", fn);
  fireEvent.mouseEnter(btn());
  fireEvent.click(btn());
  return fn;
};

describe("RuleMarkupText", () => {
  it("renders plain text untouched", () => {
    const { container } = render(<RuleMarkupText text="Deal 3 damage." />);
    expect(container).toHaveTextContent("Deal 3 damage.");
  });

  it("degrades unresolved tokens to display or id without brackets or buttons", () => {
    const raw = "Has [[quality:missing]] and [[quality:gone|Burn 2]].";
    const { container } = render(<RuleMarkupText text={raw} />);
    expect(container).toHaveTextContent("Has missing and Burn 2.");
    expect(container.textContent).not.toContain("[[");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("renders resolved token as an interactive button using the rule name", () => {
    mount("Applies [[quality:pierce]].");
    const trigger = btn();
    expect(trigger).toHaveAttribute("type", "button");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveAttribute("aria-pressed", "false");
    expect(trigger).toHaveClass("underline", "decoration-dotted");
  });

  it("renders custom display label for resolved token", () => {
    mount("Applies [[quality:pierce|Pierce 2]].");
    expect(btn("Pierce 2")).toBeInTheDocument();
  });

  it("opens popover on hover with title, type badge, and safe markdown", () => {
    mount("Applies [[quality:pierce|Pierce 2]].");
    fireEvent.mouseEnter(btn("Pierce 2"));
    const dialog = dlg();
    expect(btn("Pierce 2")).toHaveAttribute("aria-expanded", "true");
    expect(dialog).toHaveAttribute("data-pinned", "false");
    expect(dialog.querySelector("strong")).toHaveTextContent("soak");
    expect(dialog.querySelector("script")).toBeNull();
    for (const s of ["Pierce", "Weapon Qualities", "<script>alert(1)</script>"])
      expect(dialog).toHaveTextContent(s);
  });

  it("closes unpinned popover on mouseleave", () => {
    mount();
    fireEvent.mouseEnter(btn());
    expect(dlg()).toBeInTheDocument();
    fireEvent.mouseLeave(btn());
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("opens popover on focus and closes on blur when unpinned", async () => {
    mount();
    fireEvent.focus(btn());
    expect(dlg()).toBeInTheDocument();
    fireEvent.blur(btn());
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("pins popover on click without bubbling so mouseleave keeps it open", () => {
    const onParentClick = pin();
    expect(onParentClick).not.toHaveBeenCalled();
    expect(btn()).toHaveAttribute("aria-pressed", "true");
    fireEvent.mouseLeave(btn());
    expect(dlg()).toHaveAttribute("data-pinned", "true");
  });

  it.each([
    ["second trigger click", () => fireEvent.click(btn())],
    ["Escape key", () => fireEvent.keyDown(document, { key: "Escape" })],
    ["outside press", () => fireEvent.pointerDown(document.body)],
    ["close button", () => fireEvent.click(btn("Close rule"))],
  ])("dismisses and unpins popover on %s without bubbling", (_via, dismiss) => {
    const onParentClick = pin();
    dismiss();
    expect(onParentClick).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(btn()).toHaveAttribute("aria-pressed", "false");
  });
});
