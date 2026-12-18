import { describe, expect, it } from "vitest";
import { shortcutFor, type KeyPress } from "./shortcuts";

const press = (key: string, extra: Partial<KeyPress> = {}): KeyPress => ({
  key,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  target: "other",
  ...extra,
});

describe("shortcutFor", () => {
  it("maps / to focusing the search, but not while typing", () => {
    expect(shortcutFor(press("/"))).toEqual({ kind: "focusSearch" });
    expect(shortcutFor(press("/", { target: "editable" }))).toBeNull();
    expect(shortcutFor(press("/", { ctrlKey: true }))).toBeNull();
  });

  it("maps 1 to 5 to the Pages in tab order", () => {
    expect(["1", "2", "3", "4", "5"].map((k) => shortcutFor(press(k)))).toEqual(
      ["scenario", "combat", "npcs", "talents", "images"].map((page) => ({
        kind: "page",
        page,
      })),
    );
  });

  it("maps R, in either case, to toggling Règles", () => {
    expect(shortcutFor(press("r"))).toEqual({ kind: "toggleRules" });
    expect(shortcutFor(press("R"))).toEqual({ kind: "toggleRules" });
  });

  it("maps N, in either case, to toggling Noms, but not while typing", () => {
    expect(shortcutFor(press("n"))).toEqual({ kind: "toggleNames" });
    expect(shortcutFor(press("N"))).toEqual({ kind: "toggleNames" });
    expect(shortcutFor(press("n", { target: "editable" }))).toBeNull();
  });

  it("maps T, in either case, to toggling the theme", () => {
    expect(shortcutFor(press("t"))).toEqual({ kind: "toggleTheme" });
    expect(shortcutFor(press("T"))).toEqual({ kind: "toggleTheme" });
  });

  it("maps L, in either case, to switching the Language", () => {
    expect(shortcutFor(press("l"))).toEqual({ kind: "toggleLanguage" });
    expect(shortcutFor(press("L"))).toEqual({ kind: "toggleLanguage" });
    expect(shortcutFor(press("l", { target: "editable" }))).toBeNull();
  });

  it("ignores other keys", () => {
    for (const key of ["0", "6", "Enter"])
      expect(shortcutFor(press(key))).toBeNull();
  });

  it("maps Escape to closing an Overlay, even from a text field", () => {
    expect(shortcutFor(press("Escape"))).toEqual({ kind: "closeOverlay" });
    expect(shortcutFor(press("Escape", { target: "editable" }))).toEqual({
      kind: "closeOverlay",
    });
    expect(shortcutFor(press("Escape", { ctrlKey: true }))).toBeNull();
  });

  it("ignores keys typed into a text field", () => {
    expect(shortcutFor(press("1", { target: "editable" }))).toBeNull();
    expect(shortcutFor(press("r", { target: "editable" }))).toBeNull();
    expect(shortcutFor(press("t", { target: "editable" }))).toBeNull();
  });

  it("ignores keys held with Ctrl, Meta or Alt", () => {
    for (const mod of ["ctrlKey", "metaKey", "altKey"] as const) {
      expect(shortcutFor(press("1", { [mod]: true }))).toBeNull();
      expect(shortcutFor(press("r", { [mod]: true }))).toBeNull();
      expect(shortcutFor(press("t", { [mod]: true }))).toBeNull();
    }
  });
});
