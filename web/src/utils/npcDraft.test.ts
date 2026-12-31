import { npcSchema, type Npc } from "@dm-display/shared";
import { describe, expect, it } from "vitest";
import { copyNpcDraft, newNpcDraft, npcBody, npcDraft } from "./npcDraft";

const GUARD: Npc = npcSchema.parse({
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
  strainThreshold: 9,
  defense: { melee: 1, ranged: 0 },
  skills: [{ id: "vigilance" }],
  talents: [{ id: "grit", rank: 2, note: "Tient." }],
  equipment: ["Cor"],
  portrait: "pnj/guard.png",
  notes: "Veille.",
});

describe("npcBody", () => {
  it("sends back what was loaded", () => {
    expect(npcBody(npcDraft(GUARD))).toMatchObject({
      equipment: [{ fr: "Cor", en: "" }],
      portrait: "pnj/guard.png",
      notes: { fr: "Veille.", en: "" },
      skills: [{ id: "vigilance" }],
      talents: [{ id: "grit", rank: 2, note: { fr: "Tient.", en: "" } }],
    });
  });

  it("sends the abilities, weapons and equipment as rows were typed", () => {
    const body = npcBody({
      ...newNpcDraft("eldoria"),
      abilities: [
        {
          key: 0,
          name: { fr: "Mur", en: "" },
          text: { fr: "**Tient**", en: "" },
        },
      ],
      weapons: [
        {
          key: 0,
          name: { fr: "Lame", en: "Blade" },
          skill: "melee-light",
          damage: "5",
          critical: "3",
          range: "short",
          qualities: [
            { key: 0, id: "pierce", rating: "2" },
            { key: 1, id: "defensive", rating: "0" },
            { key: 2, id: "", rating: "1" },
          ],
        },
      ],
      equipment: [{ key: 0, name: { fr: "", en: "Horn" } }],
      notes: { fr: "Fuit.", en: "" },
    });
    expect(body.abilities).toEqual([
      {
        name: { fr: "Mur", en: "" },
        description: { fr: "**Tient**", en: "" },
      },
    ]);
    expect(body.weapons).toEqual([
      {
        name: { fr: "Lame", en: "Blade" },
        skill: "melee-light",
        damage: 5,
        critical: 3,
        range: "short",
        qualities: [{ id: "pierce", rating: 2 }, { id: "defensive" }],
      },
    ]);
    expect(body.equipment).toEqual([{ fr: "", en: "Horn" }]);
    expect(body.notes).toEqual({ fr: "Fuit.", en: "" });
  });

  it("drops the blank ability, weapon and equipment rows", () => {
    const draft = npcDraft(
      npcSchema.parse({
        ...GUARD,
        abilities: [{ name: "x", description: "x" }],
        weapons: [{ name: "x", skill: "melee", damage: 1, range: "engaged" }],
      }),
    );
    const body = npcBody({
      ...draft,
      abilities: [
        { key: 0, name: { fr: " ", en: "" }, text: { fr: "", en: "" } },
      ],
      weapons: draft.weapons.map((w) => ({ ...w, name: { fr: " ", en: "" } })),
      equipment: [{ key: 0, name: { fr: "", en: " " } }],
    });
    expect(body.abilities).toEqual([]);
    expect(body.weapons).toEqual([]);
    expect(body.equipment).toEqual([]);
  });

  it("sends a strain threshold for a nemesis only", () => {
    const draft = npcDraft(GUARD);
    expect(npcBody(draft)).not.toHaveProperty("strainThreshold");
    expect(npcBody({ ...draft, type: "nemesis" }).strainThreshold).toBe(9);
  });

  it("drops the rows with nothing chosen and the empty ranks", () => {
    const body = npcBody({
      ...newNpcDraft("eldoria"),
      skills: [
        { key: 0, id: "", rank: "2" },
        { key: 1, id: "melee", rank: "0" },
      ],
      talents: [{ key: 0, id: "", rank: "", note: { fr: "x", en: "" } }],
    });
    expect(body.skills).toEqual([{ id: "melee" }]);
    expect(body.talents).toEqual([]);
  });

  it.each([
    ["0", 1],
    ["1", 1],
    ["6", 6],
    ["7", 6],
    ["", 2],
  ])("brings a characteristic of %j into range", (brawn, expected) => {
    const draft = newNpcDraft("eldoria");
    const characteristics = { ...draft.characteristics, brawn };
    expect(npcBody({ ...draft, characteristics }).characteristics.brawn).toBe(
      expected,
    );
  });
});

describe("copyNpcDraft", () => {
  it("renames the copy in each Language and leaves the portrait", () => {
    const body = npcBody(copyNpcDraft(GUARD, "frostholm"));
    expect(body.name).toEqual({ fr: "Garde (copie)", en: "Guard (copy)" });
    expect(body.equipment).toEqual([{ fr: "Cor", en: "" }]);
    expect(body).not.toHaveProperty("portrait");
  });
});
