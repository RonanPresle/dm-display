import { describe, expect, it } from "vitest";
import { DEFAULT_TALENT_FILTERS } from "./talentFilter";
import { filtersForTalent, highlightFirst } from "./talentGoTo";

describe("filtersForTalent", () => {
  it("puts the name in the search and clears every other filter", () => {
    expect(filtersForTalent("Cran")).toEqual({
      ...DEFAULT_TALENT_FILTERS,
      query: "Cran",
    });
  });
});

describe("highlightFirst", () => {
  const list = [{ id: "a" }, { id: "b" }, { id: "c" }];
  it("moves the highlighted item first, keeping the others in order", () => {
    expect(highlightFirst(list, "c").map((t) => t.id)).toEqual(["c", "a", "b"]);
  });
  it("keeps the order with no highlight or an absent one", () => {
    expect(highlightFirst(list, null)).toEqual(list);
    expect(highlightFirst(list, "zz")).toEqual(list);
  });
});
