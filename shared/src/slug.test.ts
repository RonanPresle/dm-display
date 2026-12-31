import { describe, expect, it } from "vitest";
import { slug } from "./slug.ts";

describe("slug", () => {
  it.each([
    ["Posture de Fer", "posture-de-fer"],
    ["Éclair à côté, ça gêne", "eclair-a-cote-ca-gene"],
    ["Œil d'Æsir", "oeil-d-aesir"],
    ["  --Tir !!  (rapide) ??--  ", "tir-rapide"],
    ["Niveau 2", "niveau-2"],
  ])("turns %j into %j", (name, id) => {
    expect(slug(name, "talent")).toBe(id);
  });

  it.each([59, 60, 61, 120])("cuts a %i-character name at 60", (length) => {
    expect(slug("a".repeat(length), "talent")).toBe(
      "a".repeat(Math.min(length, 60)),
    );
  });

  it("leaves no dash where the cut falls", () => {
    expect(slug(`${"a".repeat(59)} b`, "talent")).toBe("a".repeat(59));
  });

  it.each(["", "  ", "!?…", "龍"])("falls back to the type for %j", (name) => {
    expect(slug(name, "talent")).toBe("talent");
  });
});
