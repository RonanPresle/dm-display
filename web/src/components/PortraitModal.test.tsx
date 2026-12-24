import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LanguageContext } from "../i18n/useCatalog";
import { PortraitModal } from "./PortraitModal";

const SRC = "/api/worlds/eldoria/images/guard.png";
const spy = () => vi.fn<() => void>();
const dlg = () => screen.getByRole("dialog", { name: "Aperçu du portrait" });
const modalImg = () =>
  within(dlg()).getByRole("img", { name: "Portrait du PNJ" });

describe("PortraitModal", () => {
  it("renders a full-screen blurred dialog containing only the portrait image", () => {
    render(<PortraitModal src={SRC} onClose={spy()} />);
    expect(dlg()).toHaveAttribute("aria-modal", "true");
    expect(dlg()).toHaveClass("fixed", "inset-0", "backdrop-blur-[30px]");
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

  it("focuses the dialog on mount and restores focus on unmount", () => {
    render(<button type="button">Trigger</button>);
    const trigger = screen.getByRole("button", { name: "Trigger" });
    trigger.focus();
    const { unmount } = render(<PortraitModal src={SRC} onClose={spy()} />);
    expect(dlg()).toHaveFocus();
    unmount();
    expect(trigger).toHaveFocus();
  });

  it("names the dialog and image in English when the Language is English", () => {
    render(
      <LanguageContext value="en">
        <PortraitModal src={SRC} onClose={spy()} />
      </LanguageContext>,
    );
    const dialog = screen.getByRole("dialog", { name: "Portrait preview" });
    expect(
      within(dialog).getByRole("img", { name: "NPC portrait" }),
    ).toBeVisible();
  });
});
