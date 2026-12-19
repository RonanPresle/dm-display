import { describe, expect, it } from "vitest";
import { en, fr, loadErrorText, translateError } from "./catalog.ts";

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

  it("shows where a file's JSON breaks and why it could not be read", () => {
    const at = { line: 3, column: 5 };
    expect(translateError(fr, "invalidJson", at)).toBe(
      "JSON invalide (ligne 3, colonne 5)",
    );
    expect(translateError(en, "invalidJson", at)).toBe(
      "Invalid JSON (line 3, column 5)",
    );
    expect(translateError(en, "readError", { errno: "EIO" })).toBe(
      "Cannot read the file (EIO)",
    );
  });

  it("names a portrait type, or its lack of extension", () => {
    const at = (ext: string) => ({ field: "portrait", ext });
    expect(translateError(en, "unsupportedPortraitType", at(".svg"))).toBe(
      "Unsupported portrait image type in “portrait”: .svg",
    );
    expect(translateError(fr, "unsupportedPortraitType", at(""))).toBe(
      "Type d'image de portrait non pris en charge dans « portrait » : (aucune extension)",
    );
  });

  it("marks a param the server left out", () => {
    expect(translateError(en, "unknownRule", {})).toBe("Unknown rule: ?");
  });
});

describe("loadErrorText", () => {
  it("translates the frontend load codes in either Language", () => {
    const http = { code: "network.httpError", params: { status: 502 } };
    expect(loadErrorText(fr, http)).toBe("Échec du chargement (HTTP 502)");
    expect(loadErrorText(en, http)).toBe("Loading failed (HTTP 502)");
    const down = { code: "network.unreachable", params: {} };
    expect(loadErrorText(en, down)).toBe("Server unreachable");
    const invalid = { code: "network.invalidResponse", params: {} };
    expect(loadErrorText(fr, invalid)).toBe("Réponse invalide du serveur");
  });

  it("translates a server code, or names one it does not know", () => {
    const missing = { code: "dataDirMissing", params: {} };
    expect(loadErrorText(en, missing)).toBe(
      "The DATA_DIR folder does not exist",
    );
    expect(loadErrorText(fr, { code: "newCode", params: {} })).toBe(
      "Erreur inconnue (newCode)",
    );
  });
});
