import { describe, expect, it } from "vitest";
import { createReferenceResolver, extractRuleRefs } from "./index.ts";

const found = (markdown: string) =>
  extractRuleRefs(markdown).map(({ type, id, display }) =>
    [type, id, display].filter(Boolean).join(" "),
  );

describe("References in Markdown", () => {
  it.each([
    ["text", "Now [[states:stun]].", ["states stun"]],
    ["emphasis", "*so [[States:Stun|dazed]]*", ["states stun dazed"]],
    ["a link label", "[see [[npcs:gorak]]](https://x.test)", ["npcs gorak"]],
    [
      "a table row with an escaped pipe",
      "| a | b |\n|---|---|\n| [[states:stun\\|dazed]] | x |",
      ["states stun dazed"],
    ],
    ["an unknown type", "[[spells:fire]]", ["spells fire"]],
    ["a missing id", "[[states:]] [[states]]", []],
    ["a code span", "Write `[[states:stun]]`.", []],
    ["a code block", "```\n[[states:stun]]\n```", []],
  ])("reads a Reference in %s", (_, markdown, refs) => {
    expect(found(markdown)).toEqual(refs);
  });

  it("keeps References in code out of what is cited and unresolved", () => {
    const gorak = { world: "w", filename: "gorak.json" };
    const resolver = createReferenceResolver({
      states: [],
      qualities: [],
      skills: [],
      talents: [],
      npcs: { world: "w", all: [gorak] },
    });
    const markdown = "`[[npcs:gorak]]` `[[npcs:nobody]]`";
    expect(resolver.cited(markdown, "npcs")).toEqual([]);
    expect(resolver.unresolved(markdown)).toEqual([]);
  });
});
