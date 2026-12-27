import { describe, expect, it } from "vitest";
import { lineKind, nextActNumeral } from "./markdownBlocks";

describe("lineKind", () => {
  it.each([
    ["# Title", "h1"],
    ["## Part", "h2"],
    ["### Scene", "h3"],
    ["#### Deeper", "p"],
    ["  * item", "li"],
    [">quote", "quote"],
    ["plain - text", "p"],
  ])("reads %s", (line, kind) => {
    const text = `before\n${line}\nafter`;
    expect(lineKind(text, 7)).toBe(kind);
    expect(lineKind(text, 7 + line.length)).toBe(kind);
  });
});

describe("nextActNumeral", () => {
  it("follows the acts headed in either Language", () => {
    expect(nextActNumeral("## Acts")).toBe("I");
    expect(nextActNumeral("### Acte I\n### Act II\n")).toBe("III");
    expect(nextActNumeral("### Act x\n".repeat(9))).toBe("X");
    expect(nextActNumeral("### Act x\n".repeat(10))).toBe("11");
  });
});
