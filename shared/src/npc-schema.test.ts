import { describe, expect, it } from "vitest";
import { npcSchema } from "./index.ts";

const stats = Object.fromEntries(
  ["brawn", "agility", "intellect", "cunning", "willpower", "presence"].map(
    (key) => [key, 2],
  ),
);
const base = {
  name: "City Guard",
  type: "minion",
  characteristics: stats,
  soak: 3,
  woundThreshold: 5,
  defense: { melee: 0, ranged: 0 },
};
const blade = { name: "Blade", skill: "Melee", damage: 7, range: "Engaged" };
const ok = (p: object) => npcSchema.safeParse({ ...base, ...p }).success;

describe("npcSchema", () => {
  it("parses a valid minion with default empty arrays", () => {
    const npc = npcSchema.parse(base);
    expect(npc).toMatchObject(base);
    const lists = ["skills", "talents", "abilities", "weapons", "equipment"];
    for (const k of lists) expect(npc[k as keyof typeof npc]).toEqual([]);
  });
  it("parses a valid rival with skills, talents, abilities, equipment", () => {
    const rival = {
      ...base,
      type: "rival",
      skills: [{ name: "Melee", rank: 2 }, { name: "Vigilance" }],
      talents: [{ name: "Adversary 1", description: "Upgrade attacks." }],
      abilities: [{ name: "Tactical", description: "Grant boost die." }],
      equipment: ["Chainmail"],
    };
    expect(npcSchema.parse(rival)).toEqual({ ...rival, weapons: [] });
  });
  it("parses a valid nemesis with weapons, strain, portrait, notes", () => {
    const nemesis = {
      ...base,
      type: "nemesis",
      strainThreshold: 14,
      weapons: [{ ...blade, critical: 2 }],
      portrait: "boss.png",
      notes: "Flees below 4 wounds.",
    };
    expect(npcSchema.parse(nemesis)).toMatchObject({
      ...nemesis,
      weapons: [{ ...blade, critical: 2, qualities: [] }],
    });
  });
  it("rejects missing required fields with structured Zod issues", () => {
    const res = npcSchema.safeParse({});
    expect(res.success).toBe(false);
    expect(res.error?.issues.map((i) => i.path[0])).toEqual(Object.keys(base));
  });
  it("rejects an invalid type", () => expect(ok({ type: "boss" })).toBe(false));
  it("trims names and rejects blank strings", () => {
    expect(npcSchema.parse({ ...base, name: " Guard " }).name).toBe("Guard");
    expect(ok({ name: "   " })).toBe(false);
  });
  it("rejects out-of-range or non-integer characteristics", () => {
    for (const brawn of [0, 7, 2.5]) {
      expect(ok({ characteristics: { ...stats, brawn } })).toBe(false);
    }
  });
  it("rejects out-of-bounds or non-integer combat stats", () => {
    const a = [{ soak: -1 }, { soak: 1.5 }, { woundThreshold: 0 }];
    const b = [{ strainThreshold: 0 }, { defense: { melee: -1, ranged: 0 } }];
    const c = [{ skills: [{ name: "Melee", rank: 0 }] }];
    const d = [{ weapons: [{ ...blade, damage: -1 }] }];
    const e = [{ weapons: [{ ...blade, critical: 0 }] }];
    for (const p of [...a, ...b, ...c, ...d, ...e]) expect(ok(p)).toBe(false);
  });
  it("accepts a portrait path relative to the World's images/", () => {
    for (const portrait of ["boss.png", "pnj/capitaine.png", "a b/c/d.png"])
      expect(ok({ portrait })).toBe(true);
  });
  it("rejects unsafe or blank portrait paths", () => {
    const bad = ["", " ", ".", ".env", "../a", "a/../b", "a/.x", "/a", "a/"];
    const more = ["a//b", "a\\b", "a\0b"];
    for (const portrait of [...bad, ...more])
      expect(ok({ portrait })).toBe(false);
  });
});
