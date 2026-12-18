import type { NpcRecord } from "@dm-display/shared";
import { describe, expect, it } from "vitest";
import type { Illustration } from "./illustrationScope";
import {
  citedIllustrations,
  citedNpcs,
  referencesOpen,
} from "./scenarioReferences";

const npc = (world: string, stem: string) =>
  ({ id: `${world}/${stem}`, world, filename: `${stem}.json` }) as NpcRecord;
const NPCS = [
  npc("eldoria", "city-guard"),
  npc("eldoria", "mage"),
  npc("frostholm", "yeti"),
];

describe("citedNpcs", () => {
  it("lists NPCs in order of first mention, once each", () => {
    const md =
      "[[npcs:mage]] then [[npcs:city-guard|the captain]], [[npcs:mage]]";
    expect(citedNpcs(md, "eldoria", NPCS).map((n) => n.id)).toEqual([
      "eldoria/mage",
      "eldoria/city-guard",
    ]);
  });

  it("ignores unknown stems, other Worlds' NPCs and other markup types", () => {
    const md = "[[npcs:yeti]] [[npcs:ghost]] [[rules:mage]]";
    expect(citedNpcs(md, "eldoria", NPCS)).toEqual([]);
  });

  it("matches stems case-insensitively", () => {
    expect(citedNpcs("[[NPCs:Mage]]", "eldoria", NPCS)).toHaveLength(1);
  });
});

describe("referencesOpen", () => {
  it("uses the stored choice on a wide screen, shown by default", () => {
    expect(referencesOpen(null, true, false)).toBe(true);
    expect(referencesOpen(false, true, true)).toBe(false);
  });

  it("ignores the stored choice below 1200px", () => {
    expect(referencesOpen(true, false, false)).toBe(false);
    expect(referencesOpen(false, false, true)).toBe(true);
  });
});

const illus = (id: string, world: string | null = null) =>
  ({
    id,
    world,
    url: `/img/${id}`,
    title: { fr: id },
    category: "map",
  }) as Illustration;

describe("citedIllustrations", () => {
  const ALL = [
    illus("map"),
    illus("tower", "frostholm"),
    illus("gate", "eldoria"),
  ];

  it("lists Illustrations in order of first mention, once each, of any scope", () => {
    const md =
      "[[illustrations:tower]] [[illustrations:map|plan]] [[illustrations:tower]]";
    expect(citedIllustrations(md, ALL).map((i) => i.id)).toEqual([
      "tower",
      "map",
    ]);
  });

  it("leaves out unknown ids and other markup types", () => {
    const md = "[[illustrations:ghost]] [[npcs:map]] [[rules:map]]";
    expect(citedIllustrations(md, ALL)).toEqual([]);
  });

  it("leaves out an id present more than once", () => {
    const all = [illus("map"), illus("map", "eldoria"), illus("gate")];
    const md = "[[illustrations:map]] [[illustrations:gate]]";
    expect(citedIllustrations(md, all).map((i) => i.id)).toEqual(["gate"]);
  });

  it("resolves a mixed-case reference", () => {
    expect(citedIllustrations("[[illustrations:MAP]]", ALL)).toHaveLength(1);
  });
});
