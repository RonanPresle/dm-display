import type { ApiIllustrationsResponse } from "@dm-display/shared";
import { describe, expect, it } from "vitest";
import { filterByCategory, scopeIllustrations } from "./illustrationScope";

type Illustration = ApiIllustrationsResponse["illustrations"][number];
const make = (
  id: string,
  world: string | null,
  category: Illustration["category"] = "map",
): Illustration => ({ id, world, url: `/u/${id}`, title: id, category });
const ids = (list: Illustration[]) => list.map((i) => i.id);

describe("scopeIllustrations", () => {
  const all = [
    make("c1", null),
    make("z1", "zeta"),
    make("a1", "alpha"),
    make("z2", "zeta"),
    make("c2", null),
    make("a2", "alpha"),
  ];

  it("shows a World's own Illustrations, then Common's, each in catalog order", () => {
    expect(ids(scopeIllustrations(all, "zeta"))).toEqual([
      "z1",
      "z2",
      "c1",
      "c2",
    ]);
  });

  it("shows every World alphabetically, then Common, under all Worlds", () => {
    expect(ids(scopeIllustrations(all, ""))).toEqual([
      "a1",
      "a2",
      "z1",
      "z2",
      "c1",
      "c2",
    ]);
  });

  it("shows only Common for a World without a catalog", () => {
    expect(ids(scopeIllustrations(all, "frostholm"))).toEqual(["c1", "c2"]);
  });
});

describe("filterByCategory", () => {
  const list = [make("a", null, "map"), make("b", null, "npc")];

  it("keeps everything for all, else only the category", () => {
    expect(ids(filterByCategory(list, "all"))).toEqual(["a", "b"]);
    expect(ids(filterByCategory(list, "npc"))).toEqual(["b"]);
    expect(filterByCategory(list, "lore")).toEqual([]);
  });
});
