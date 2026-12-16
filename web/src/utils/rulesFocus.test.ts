import { describe, expect, it } from "vitest";
import type { ListedRule } from "./ruleSearch";
import { dropHighlight, highlightFirst, rulesStartState } from "./rulesFocus";

const rule = (type: string, id: string, name: string): ListedRule => ({
  type,
  id,
  typeLabel: type,
  name: { text: name, lang: "fr", isFallback: false },
  description: { text: "", lang: "fr", isFallback: false },
  texts: [],
});
const RULES = [rule("states", "a", "Dazed"), rule("states", "b", "Stunned")];

describe("rulesStartState", () => {
  it("opens on the last chip with an empty search and no highlight", () => {
    expect(rulesStartState(null, RULES, "qualities")).toEqual({
      chip: "qualities",
      query: "",
      highlight: null,
    });
  });

  it("opens on the entry's chip with its name searched and highlighted", () => {
    expect(
      rulesStartState({ type: "states", id: "b" }, RULES, "qualities"),
    ).toEqual({ chip: "states", query: "Stunned", highlight: "states:b" });
  });

  it("falls back to the stored chip when the entry is gone", () => {
    expect(
      rulesStartState({ type: "states", id: "zz" }, RULES, "qualities"),
    ).toEqual({ chip: "qualities", query: "", highlight: null });
  });
});

describe("highlightFirst", () => {
  it("moves the highlighted entry first, keeping the others in order", () => {
    const three = [...RULES, rule("states", "c", "Zapped")];
    expect(highlightFirst(three, "states:c").map((r) => r.id)).toEqual([
      "c",
      "a",
      "b",
    ]);
  });

  it("leaves the list alone without a highlight", () => {
    expect(highlightFirst(RULES, null)).toBe(RULES);
  });
});

describe("dropHighlight", () => {
  it("clears the highlight only", () => {
    expect(
      dropHighlight({ chip: "states", query: "x", highlight: "states:b" }),
    ).toEqual({ chip: "states", query: "x", highlight: null });
  });
});
