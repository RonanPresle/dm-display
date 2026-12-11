import { describe, expect, it } from "vitest";
import { en, fr, translateError } from "./catalog.ts";

describe("translateError", () => {
  it("fills a known code's message with its params", () => {
    expect(translateError(fr, "tooSmall", { field: "stats.brawn" })).toBe(
      "Valeur trop petite dans « stats.brawn »",
    );
    expect(translateError(en, "tooSmall", { field: "stats.brawn" })).toBe(
      "Value too small in “stats.brawn”",
    );
  });

  it("shows the fallback with the code for a code it does not know", () => {
    expect(translateError(fr, "brandNewCode", {})).toBe(
      "Erreur inconnue (brandNewCode)",
    );
    expect(translateError(en, "brandNewCode", {})).toBe(
      "Unknown error (brandNewCode)",
    );
  });

  it("does not take an inherited property name for a known code", () => {
    expect(translateError(en, "toString", {})).toBe("Unknown error (toString)");
  });

  it("marks a param the server left out", () => {
    expect(translateError(en, "unknownRule", {})).toBe("Unknown rule: ?");
  });
});
