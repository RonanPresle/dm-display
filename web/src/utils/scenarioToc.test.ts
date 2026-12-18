import { describe, expect, it } from "vitest";
import { currentAnchor, tocEntries } from "./scenarioToc";

describe("tocEntries", () => {
  it("lists h2 and h3 with their line anchor, leaving h1 and h4 out", () => {
    const md = "# Title\n\n## Act one\n\ntext\n\n### Scene\n\n#### Detail\n";
    expect(tocEntries(md)).toEqual([
      { anchor: "a3", level: 2, text: "Act one" },
      { anchor: "a7", level: 3, text: "Scene" },
    ]);
  });

  it("ignores headings in fenced code and non-headings", () => {
    const md = "```\n## not\n```\n##nospace\n    ## indented\n## Real ##\n";
    expect(tocEntries(md)).toEqual([{ anchor: "a6", level: 2, text: "Real" }]);
  });

  it("shows the plain text of a heading", () => {
    expect(tocEntries("## The **bold** [link](x) `code`")).toEqual([
      { anchor: "a1", level: 2, text: "The bold link code" },
    ]);
  });

  it("is empty without headings", () => {
    expect(tocEntries("Just text")).toEqual([]);
  });
});

describe("currentAnchor", () => {
  const tops = [
    { anchor: "a1", top: 100 },
    { anchor: "a2", top: 500 },
  ];
  it("is the first section before any heading is reached", () => {
    expect(currentAnchor(tops, 60)).toBe("a1");
  });
  it("switches exactly when a heading reaches the line", () => {
    expect(currentAnchor(tops, 100)).toBe("a1");
    expect(currentAnchor([{ anchor: "a1", top: 61 }, tops[1]!], 60)).toBe("a1");
    expect(currentAnchor([tops[0]!, { anchor: "a2", top: 60 }], 60)).toBe("a2");
  });
  it("is null without sections", () => {
    expect(currentAnchor([], 60)).toBeNull();
  });
});
