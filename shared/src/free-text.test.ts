import { describe, expect, it } from "vitest";
import { bothTexts, freeTextSchema, pickText } from "./index.ts";

describe("free text", () => {
  it("parses a plain string or { fr, en }, and rejects an empty object", () => {
    expect(freeTextSchema.parse(" Sonné ")).toBe("Sonné");
    expect(freeTextSchema.parse({ en: "Stunned" })).toEqual({ en: "Stunned" });
    expect(freeTextSchema.safeParse({}).success).toBe(false);
    expect(freeTextSchema.safeParse({ fr: " " }).success).toBe(false);
  });

  it("picks the chosen Language when it is there", () => {
    const text = { fr: "Sonné", en: "Stunned" };
    expect(pickText(text, "en")).toEqual({
      text: "Stunned",
      lang: "en",
      isFallback: false,
    });
    expect(pickText(text, "fr")).toEqual({
      text: "Sonné",
      lang: "fr",
      isFallback: false,
    });
  });

  it("reads a plain string as French", () => {
    expect(pickText("Sonné", "fr")).toEqual({
      text: "Sonné",
      lang: "fr",
      isFallback: false,
    });
    expect(pickText("Sonné", "en")).toEqual({
      text: "Sonné",
      lang: "fr",
      isFallback: true,
    });
  });

  it("falls back to French, or to English when only English exists", () => {
    expect(pickText({ fr: "Sonné" }, "en")).toEqual({
      text: "Sonné",
      lang: "fr",
      isFallback: true,
    });
    expect(pickText({ en: "Stunned" }, "fr")).toEqual({
      text: "Stunned",
      lang: "en",
      isFallback: true,
    });
  });

  it("lists every language variant, for search and markup checks", () => {
    expect(bothTexts("Sonné")).toEqual(["Sonné"]);
    expect(bothTexts({ fr: "Sonné", en: "Stunned" })).toEqual([
      "Sonné",
      "Stunned",
    ]);
    expect(bothTexts({ en: "Stunned" })).toEqual(["Stunned"]);
  });
});
