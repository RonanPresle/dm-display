import { describe, expect, it } from "vitest";
import {
  extractRuleRefs,
  parseRuleMarkup,
  renderRuleMarkupPlainText,
} from "./index.ts";

const txt = (text: string) => ({ kind: "text" as const, text });

describe("rule markup parser", () => {
  it("returns a single text segment for plain text", () => {
    expect(parseRuleMarkup("Plain text")).toEqual([txt("Plain text")]);
  });
  it("returns empty array for empty string", () => {
    expect(parseRuleMarkup("")).toEqual([]);
  });
  it("parses [[type:id]] refs with lowercase normalized slugs", () => {
    const raw = "[[Qualities:Pierce_1-A]]";
    expect(parseRuleMarkup(`Has ${raw} here`)).toEqual([
      txt("Has "),
      { kind: "ref", type: "qualities", id: "pierce_1-a", raw },
      txt(" here"),
    ]);
  });
  it("parses [[type:id|display]] preserving display verbatim", () => {
    const raw = "[[Qualities:Pierce|Pierce 2]]";
    expect(parseRuleMarkup(raw)).toEqual([
      {
        kind: "ref",
        type: "qualities",
        id: "pierce",
        display: "Pierce 2",
        raw,
      },
    ]);
  });
  it("keeps malformed or unmatched brackets as merged plain text", () => {
    const cases = [
      ..."[[foo]] [[:id]] [[type:]] [[type:id|]] [[type:id|a|b]] [[unclosed a]b".split(
        " ",
      ),
      "[[type:id|   ]]",
      "[[bad space:id]]",
      "a [[type:id|   ]] b",
    ];
    for (const input of cases) {
      expect(parseRuleMarkup(input)).toEqual([txt(input)]);
    }
  });
  it("recovers valid refs after stray brackets and forbids [ in display", () => {
    const raw = "[[qualities:pierce|Pierce 2]]";
    expect(parseRuleMarkup(`[[broken ${raw}`)).toEqual([
      txt("[[broken "),
      {
        kind: "ref",
        type: "qualities",
        id: "pierce",
        display: "Pierce 2",
        raw,
      },
    ]);
    const raw2 = "[[qualities:pierce]]";
    expect(parseRuleMarkup(`[[a:b|x ${raw2}`)).toEqual([
      txt("[[a:b|x "),
      { kind: "ref", type: "qualities", id: "pierce", raw: raw2 },
    ]);
  });
  it("extracts only rule references without segment kind", () => {
    const r1 = "[[qualities:pierce]]";
    const r2 = "[[states:stun|Stun 2]]";
    expect(extractRuleRefs(`Uses ${r1} and ${r2}.`)).toEqual([
      { type: "qualities", id: "pierce", raw: r1 },
      { type: "states", id: "stun", display: "Stun 2", raw: r2 },
    ]);
  });
  it("renders plain text using display, resolveName, then id fallback", () => {
    const input = "A [[q:pierce|Pierce 2]], [[q:stun]], and [[q:unknown]].";
    const resolve = (t: string, id: string) =>
      t === "q" && id === "stun" ? "Stun Damage" : undefined;
    expect(renderRuleMarkupPlainText(input, resolve)).toBe(
      "A Pierce 2, Stun Damage, and unknown.",
    );
    expect(renderRuleMarkupPlainText("[[q:stun]]")).toBe("stun");
  });
});
