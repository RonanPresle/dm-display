import { describe, expect, it } from "vitest";
import {
  ILLUSTRATION_CATEGORIES,
  illustrationEntrySchema,
  illustrationFileSchema,
} from "./index.ts";

const entry = {
  id: "tavern-map",
  file: "maps/tavern.png",
  title: { fr: "La taverne", en: "The tavern" },
  category: "map",
};
const ok = (v: unknown) => illustrationEntrySchema.safeParse(v).success;

describe("illustrationEntrySchema", () => {
  it("accepts an entry of each category", () => {
    expect(ILLUSTRATION_CATEGORIES).toEqual([
      "map",
      "place",
      "npc",
      "lore",
      "handout",
    ]);
    for (const category of ILLUSTRATION_CATEGORIES)
      expect(ok({ ...entry, category })).toBe(true);
  });

  it("rejects a missing field, an unknown category and a bad id", () => {
    for (const field of Object.keys(entry))
      expect(ok({ ...entry, [field]: undefined })).toBe(false);
    expect(ok({ ...entry, category: "monster" })).toBe(false);
    for (const id of ["Tavern", "-tavern", "a b", "", "a/b"])
      expect(ok({ ...entry, id })).toBe(false);
  });

  it("accepts an image file, in a subfolder, in any case of extension", () => {
    for (const file of ["a.png", "a/b.jpeg", "A.WEBP", "x.gif", "y.avif"])
      expect(ok({ ...entry, file })).toBe(true);
  });

  it("rejects `..`, absolute paths and other extensions in file", () => {
    const bad = [
      "../a.png",
      "a/../b.png",
      "/etc/a.png",
      "C:\\a.png",
      "a\\b.png",
      "a.svg",
      "a.png.txt",
      "a",
      "",
    ];
    for (const file of bad) expect(ok({ ...entry, file })).toBe(false);
  });
});

describe("illustrationFileSchema", () => {
  it("is an object with an optional $schema and entries", () => {
    const file = { $schema: "../s.json", entries: [entry] };
    expect(illustrationFileSchema.safeParse(file).success).toBe(true);
    expect(illustrationFileSchema.safeParse([entry]).success).toBe(false);
  });
});
