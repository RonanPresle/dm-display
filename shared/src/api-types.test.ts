import { describe, expect, it } from "vitest";
import { apiIllustrationsResponseSchema } from "./api-types.ts";

const item = {
  id: "tavern-map",
  world: "eldoria",
  url: "/api/worlds/eldoria/images/maps/tavern.png",
  title: { fr: "La taverne", en: "The tavern" },
  category: "map",
};
const parse = (illustrations: unknown[]) =>
  apiIllustrationsResponseSchema.safeParse({ illustrations, warnings: [] });

describe("apiIllustrationsResponseSchema", () => {
  it("accepts a World item, a Common item (world null) and a plain title", () => {
    const common = { ...item, world: null, title: "Un conte" };
    expect(parse([item, common]).success).toBe(true);
  });

  it("rejects an item without a url, with an unknown category or a missing world", () => {
    const { url: _url, ...noUrl } = item;
    const { world: _world, ...noWorld } = item;
    for (const bad of [noUrl, noWorld, { ...item, category: "poster" }])
      expect(parse([bad]).success).toBe(false);
  });

  it("requires the warnings list", () => {
    const r = apiIllustrationsResponseSchema.safeParse({ illustrations: [] });
    expect(r.success).toBe(false);
  });
});
