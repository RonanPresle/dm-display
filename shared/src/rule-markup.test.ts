import { describe, expect, it } from "vitest";
import { parseRuleMarkup } from "./index.ts";

describe("rule markup parser", () => {
  it("returns a single text segment for plain text", () => {
    expect(parseRuleMarkup("Plain text")).toEqual([
      { kind: "text", text: "Plain text" },
    ]);
  });

  it("returns empty array for empty string", () => {
    expect(parseRuleMarkup("")).toEqual([]);
  });

  it("parses [[type:id]] refs with lowercase normalized slugs", () => {
    expect(parseRuleMarkup("Has [[Qualities:Pierce_1-A]] here")).toEqual([
      { kind: "text", text: "Has " },
      {
        kind: "ref",
        type: "qualities",
        id: "pierce_1-a",
        raw: "[[Qualities:Pierce_1-A]]",
      },
      { kind: "text", text: " here" },
    ]);
  });
});
