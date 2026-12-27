import { describe, expect, it } from "vitest";
import { mergeOfficial } from "./merge-official.ts";

const entry = (path: string, index: number, id: string, name = id) => ({
  path,
  index,
  value: { id, name },
  etag: "",
});
const dup = (path: string, field: string, id: string) => ({
  path,
  code: "duplicateTalentId",
  params: { field, id },
});

describe("mergeOfficial", () => {
  it("keeps Custom entries whose id is new, in order, with their file", () => {
    const custom = [entry("a.json", 0, "x"), entry("b.json", 0, "y")];
    expect(mergeOfficial([{ id: "o" }], custom, "duplicateTalentId")).toEqual({
      entries: custom,
      warnings: [],
    });
  });

  it("drops a Custom entry reusing an Official id, naming its field", () => {
    const custom = [entry("a.json", 0, "x"), entry("a.json", 1, "o")];
    expect(mergeOfficial([{ id: "o" }], custom, "duplicateTalentId")).toEqual({
      entries: [custom[0]],
      warnings: [dup("a.json", "entries.1.id", "o")],
    });
  });

  it("keeps the first of Custom entries sharing an id, across files", () => {
    const custom = [
      entry("a.json", 0, "x", "first"),
      entry("a.json", 2, "x", "second"),
      entry("b.json", 0, "x", "third"),
    ];
    expect(mergeOfficial([], custom, "duplicateRuleId")).toEqual({
      entries: [custom[0]],
      warnings: [
        { ...dup("a.json", "entries.2.id", "x"), code: "duplicateRuleId" },
        { ...dup("b.json", "entries.0.id", "x"), code: "duplicateRuleId" },
      ],
    });
  });
});
