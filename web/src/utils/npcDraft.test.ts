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
  it("keeps what the editor does not show", () => {
    expect(npcBody(npcDraft(GUARD))).toMatchObject({
      equipment: ["Cor"],
      portrait: "pnj/guard.png",
      notes: "Veille.",
      skills: [{ id: "vigilance" }],
      talents: [{ id: "grit", rank: 2, note: { fr: "Tient.", en: "" } }],
    });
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
      talents: [{ key: 0, id: "", rank: "", noteFr: "x", noteEn: "" }],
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
    expect(body.equipment).toEqual(["Cor"]);
    expect(body).not.toHaveProperty("portrait");
  });
});
