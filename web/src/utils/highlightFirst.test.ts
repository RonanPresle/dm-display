import { describe, expect, it } from "vitest";
import { highlightFirst } from "./highlightFirst";

describe("highlightFirst", () => {
  const list = [{ id: "a" }, { id: "b" }, { id: "c" }];
  const byId = (i: { id: string }) => i.id;
  it("moves the highlighted item first, keeping the others in order", () => {
    expect(highlightFirst(list, byId, "c").map(byId)).toEqual(["c", "a", "b"]);
  });
  it("keeps the order with no highlight or an absent one", () => {
    expect(highlightFirst(list, byId, null)).toEqual(list);
    expect(highlightFirst(list, byId, "zz")).toEqual(list);
  });
});
