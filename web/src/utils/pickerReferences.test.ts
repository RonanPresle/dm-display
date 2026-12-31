import { npcSchema, type NpcRecord } from "@dm-display/shared";
import { describe, expect, it } from "vitest";
import { CATALOGS } from "../i18n/catalog";
import { ruleLookupOf } from "../test/ruleLookup";
import type { Illustration } from "./illustrationScope";
import { ruleReferences, worldReferences } from "./pickerReferences";

const { sources } = ruleLookupOf({
  states: [
    {
      id: "staggered",
      name: { fr: "Chancelant", en: "Staggered" },
      description: "Perd **sa** manœuvre_libre.",
    },
  ],
  talents: [
    {
      id: "grit",
      tier: 1,
      activation: "passive",
      ranked: false,
      isCustom: true,
      name: "Cran",
      description: "Ignore _l’état_ [[states:staggered]].",
    },
  ],
});

describe("ruleReferences", () => {
  it("names entries in the field's Language, the other one beside", () => {
    expect(ruleReferences(sources, "en")).toMatchObject([
      { type: "states", name: "Staggered", otherName: "Chancelant" },
      // French only: shown as is, with no other name.
      { type: "talents", name: "Cran", otherName: "" },
    ]);
  });

  it("describes each in plain text", () => {
    expect(ruleReferences(sources, "fr").map((r) => r.description)).toEqual([
      "Perd sa manœuvre_libre.",
      "Ignore l’état Chancelant.",
    ]);
  });
});

const npc = (world: string, stem: string): NpcRecord => ({
  ...npcSchema.parse({
    name: { fr: "Garde", en: "Guard" },
    type: "rival",
    characteristics: {
      brawn: 3,
      agility: 2,
      intellect: 2,
      cunning: 2,
      willpower: 2,
      presence: 2,
    },
    soak: 4,
    woundThreshold: 12,
    defense: { melee: 0, ranged: 1 },
  }),
  id: `${world}/${stem}`,
  world,
  filename: `${stem}.json`,
});

const art = (id: string, world: string | null): Illustration => ({
  id,
  world,
  url: `/${id}.png`,
  title: "Plan",
  category: "map",
});

describe("worldReferences", () => {
  const offered = (list: ReturnType<typeof worldReferences>) =>
    list.filter((r) => !r.unlisted).map((r) => `${r.type}:${r.id}`);
  const list = worldReferences(
    [npc("eldoria", "City-Guard"), npc("frostholm", "yeti")],
    [art("here", "eldoria"), art("shared", null), art("far", "frostholm")],
    "eldoria",
    "en",
    CATALOGS.en,
  );

  it("offers the World's NPCs, and the Illustrations of it and of Common", () => {
    expect(offered(list)).toEqual([
      "npcs:city-guard",
      "illustrations:here",
      "illustrations:shared",
    ]);
  });

  it("keeps another World's Illustration citable, without offering it", () => {
    expect(list).toContainEqual(
      expect.objectContaining({ id: "far", unlisted: true }),
    );
  });

  it("describes an NPC by its type and stats, an Illustration by its category", () => {
    expect(list.map((r) => r.description)).toEqual([
      "Rival · Soak 4 · WT 12 · Def. 0/1",
      "Map",
      "Map · Common",
      "Map",
    ]);
  });
});
