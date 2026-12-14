import { npcSchema, type NpcRecord } from "@dm-display/shared";
import { describe, expect, it } from "vitest";
import { DEFAULT_NPC_FILTERS, filterNpcs, isNpcFiltered } from "./npcFilters";
import { EMPTY_RULE_LOOKUP } from "./ruleLookup";

const record = (
  name: string,
  type: NpcRecord["type"] = "rival",
): NpcRecord => ({
  ...npcSchema.parse({
    name,
    type,
    characteristics: {
      brawn: 2,
      agility: 2,
      intellect: 2,
      cunning: 2,
      willpower: 2,
      presence: 2,
    },
    soak: 3,
    woundThreshold: 8,
    defense: { melee: 0, ranged: 0 },
  }),
  id: `w/${name}`,
  world: "w",
  filename: `${name}.json`,
});

describe("isNpcFiltered", () => {
  it("is false by default", () => {
    expect(isNpcFiltered(DEFAULT_NPC_FILTERS)).toBe(false);
  });
  it("is true as soon as the search has text", () => {
    expect(isNpcFiltered({ ...DEFAULT_NPC_FILTERS, query: "x" })).toBe(true);
  });
  it("counts a blank search, which Effacer can still empty", () => {
    expect(isNpcFiltered({ ...DEFAULT_NPC_FILTERS, query: "   " })).toBe(true);
  });
});

describe("isNpcFiltered by type", () => {
  it("is true once a type other than all is chosen", () => {
    expect(isNpcFiltered({ ...DEFAULT_NPC_FILTERS, type: "nemesis" })).toBe(
      true,
    );
  });
});

describe("filterNpcs", () => {
  const npcs = [record("Guard"), record("Mage")];
  it("keeps every NPC by default", () => {
    expect(filterNpcs(npcs, DEFAULT_NPC_FILTERS, EMPTY_RULE_LOOKUP)).toEqual(
      npcs,
    );
  });
  it("keeps the NPCs the search matches", () => {
    const filters = { ...DEFAULT_NPC_FILTERS, query: "mag" };
    expect(filterNpcs(npcs, filters, EMPTY_RULE_LOOKUP)).toEqual([npcs[1]]);
  });
  it("keeps only the chosen type", () => {
    const mixed = [record("A", "minion"), record("B", "nemesis")];
    const filters = { ...DEFAULT_NPC_FILTERS, type: "minion" } as const;
    expect(filterNpcs(mixed, filters, EMPTY_RULE_LOOKUP)).toEqual([mixed[0]]);
  });
  it("combines the type with the search", () => {
    const mixed = [record("Guard", "minion"), record("Guard2", "rival")];
    const filters = { query: "guard", type: "rival" } as const;
    expect(filterNpcs(mixed, filters, EMPTY_RULE_LOOKUP)).toEqual([mixed[1]]);
  });
});
