import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PortraitModal } from "./PortraitModal";

const SRC = "/api/worlds/eldoria/assets/guard.png";
const spy = () => vi.fn<() => void>();
const dlg = () => screen.getByRole("dialog", { name: "Portrait preview" });
const modalImg = () => within(dlg()).getByRole("img", { name: "NPC portrait" });

describe("PortraitModal", () => {
  it("renders a full-screen blurred dialog containing only the portrait image", () => {
    render(<PortraitModal src={SRC} onClose={spy()} />);
    expect(dlg()).toHaveAttribute("aria-modal", "true");
    expect(dlg()).toHaveClass("fixed", "inset-0", "backdrop-blur-xl");
    expect(dlg()).toHaveTextContent("");
    expect(dlg().children).toHaveLength(1);
    expect(modalImg()).toHaveAttribute("src", SRC);
    expect(modalImg()).not.toHaveAttribute("title");
  });

  it("closes on backdrop click but not when clicking the image", () => {
    const onClose = spy();
    render(<PortraitModal src={SRC} onClose={onClose} />);
    fireEvent.click(modalImg());
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(dlg());
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes on Escape key press and ignores other keys", () => {
    const onClose = spy();
    render(<PortraitModal src={SRC} onClose={onClose} />);
    fireEvent.keyDown(window, { key: "Enter" });
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("focuses the dialog on mount and restores focus on unmount", () => {
    render(<button type="button">Trigger</button>);
    const trigger = screen.getByRole("button", { name: "Trigger" });
    trigger.focus();
    const { unmount } = render(<PortraitModal src={SRC} onClose={spy()} />);
    expect(dlg()).toHaveFocus();
    unmount();
    expect(trigger).toHaveFocus();
  });
});
