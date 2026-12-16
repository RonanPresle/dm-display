import { describe, expect, it } from "vitest";
import { DEFAULT_TALENT_FILTERS } from "./talentFilter";
import { filtersForTalent } from "./talentGoTo";

describe("filtersForTalent", () => {
  it("puts the name in the search and clears every other filter", () => {
    expect(filtersForTalent("Cran")).toEqual({
      ...DEFAULT_TALENT_FILTERS,
      query: "Cran",
    });
  });
});
