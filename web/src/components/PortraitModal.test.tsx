import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PortraitModal } from "./PortraitModal";

const SRC = "/api/worlds/eldoria/assets/guard.png";
const spy = () => vi.fn<() => void>();

describe("PortraitModal", () => {
  it("renders a full-screen blurred dialog containing only the portrait image", () => {
    render(<PortraitModal src={SRC} onClose={spy()} />);

    const dialog = screen.getByRole("dialog", { name: "Portrait preview" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveClass("fixed", "inset-0", "backdrop-blur-xl");
    expect(dialog).toHaveTextContent("");
    expect(dialog.children).toHaveLength(1);

    const img = within(dialog).getByRole("img", { name: "NPC portrait" });
    expect(img).toHaveAttribute("src", SRC);
    expect(img).not.toHaveAttribute("title");
  });

  it("closes on backdrop click but not when clicking the image", () => {
    const onClose = spy();
    render(<PortraitModal src={SRC} onClose={onClose} />);
    fireEvent.click(screen.getByRole("img", { name: "NPC portrait" }));
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("dialog", { name: "Portrait preview" }));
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
    const { rerender } = render(<button type="button">Trigger</button>);
    const trigger = screen.getByRole("button", { name: "Trigger" });
    trigger.focus();
    rerender(
      <>
        <button type="button">Trigger</button>
        <PortraitModal src={SRC} onClose={spy()} />
      </>,
    );
    expect(
      screen.getByRole("dialog", { name: "Portrait preview" }),
    ).toHaveFocus();
    rerender(<button type="button">Trigger</button>);
    expect(trigger).toHaveFocus();
  });
});
