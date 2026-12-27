import { vi } from "vitest";

/**
 * jsdom has no `execCommand`. Like the browser's, this one replaces the
 * focused textarea's selection and fires `input`.
 */
export function fakeExecCommand() {
  const execCommand = vi.fn<
    (command: string, ui?: boolean, value?: string) => boolean
  >((command, _ui, value = "") => {
    const field = document.activeElement;
    if (!(field instanceof HTMLTextAreaElement)) return false;
    if (command !== "insertText" && command !== "delete") return false;
    const insert = command === "delete" ? "" : value;
    field.setRangeText(insert, field.selectionStart, field.selectionEnd, "end");
    field.dispatchEvent(new InputEvent("input", { bubbles: true }));
    return true;
  });
  Object.defineProperty(document, "execCommand", {
    configurable: true,
    value: execCommand,
  });
  return execCommand;
}
