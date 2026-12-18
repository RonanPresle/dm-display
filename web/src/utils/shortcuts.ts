import { PAGES, type Page } from "./pages";

export type ShellAction =
  | { kind: "page"; page: Page }
  | { kind: "toggleRules" }
  | { kind: "toggleNames" }
  | { kind: "toggleTheme" }
  | { kind: "toggleLanguage" }
  | { kind: "focusSearch" }
  | { kind: "closeOverlay" };

/** Where the key was pressed: an editable target means the GM is typing. */
export type KeyTarget = "editable" | "other";

export type KeyPress = {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  target: KeyTarget;
};

/** The shell action for a keypress, or null when the key isn't a shortcut. */
export function shortcutFor(press: KeyPress): ShellAction | null {
  if (press.ctrlKey || press.metaKey || press.altKey) return null;
  // Escape still closes an Overlay from its own search field.
  if (press.key === "Escape") return { kind: "closeOverlay" };
  if (press.target === "editable") return null;
  if (press.key === "/") return { kind: "focusSearch" };
  const letter = press.key.toLowerCase();
  if (letter === "r") return { kind: "toggleRules" };
  if (letter === "n") return { kind: "toggleNames" };
  if (letter === "t") return { kind: "toggleTheme" };
  if (letter === "l") return { kind: "toggleLanguage" };
  const page = /^[1-9]$/.test(press.key)
    ? PAGES[Number(press.key) - 1]
    : undefined;
  return page ? { kind: "page", page } : null;
}

const EDITABLE =
  'input, select, textarea, [contenteditable]:not([contenteditable="false"])';

/** Classifies a keydown target for the shortcut guard. */
export function keyTargetOf(target: EventTarget | null): KeyTarget {
  return target instanceof Element && target.closest(EDITABLE)
    ? "editable"
    : "other";
}
