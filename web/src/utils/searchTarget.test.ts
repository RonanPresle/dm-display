import { describe, expect, it } from "vitest";
import { focusSearch, searchTargetName } from "./searchTarget";

describe("searchTargetName", () => {
  it("targets the Rules drawer search when it is open, whatever the Page", () => {
    expect(searchTargetName("npcs", "rules")).toBe("rules");
    expect(searchTargetName("talents", "rules")).toBe("rules");
  });

  it("targets the active Page search when no drawer is open", () => {
    expect(searchTargetName("npcs", null)).toBe("npcs");
    expect(searchTargetName("talents", null)).toBe("talents");
  });

  it("targets nothing under a drawer that has no search", () => {
    expect(searchTargetName("npcs", "warnings")).toBeNull();
    expect(searchTargetName("npcs", "translations")).toBeNull();
  });
});

describe("focusSearch", () => {
  it("focuses the field with that data-search name", () => {
    document.body.innerHTML =
      '<input data-search="npcs"><input data-search="talents">';
    expect(focusSearch(document, "talents")).toBe(true);
    expect(document.activeElement).toBe(
      document.querySelector('[data-search="talents"]'),
    );
  });

  it("reports false when no field matches", () => {
    document.body.innerHTML = "";
    expect(focusSearch(document, "npcs")).toBe(false);
  });
});
