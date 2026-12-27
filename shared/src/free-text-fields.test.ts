import { describe, expect, it } from "vitest";
import {
  illustrationTextFields,
  markupTexts,
  npcTextFields,
  ruleTextFields,
  skillTextFields,
  talentTextFields,
} from "./index.ts";

const markupPaths = (fields: { path: string; markup: boolean }[]) =>
  fields.filter((f) => f.markup).map((f) => f.path);

describe("free-text fields", () => {
  it("lists every NPC free text in file order, with Rule markup in all but name and weapon names", () => {
    const fields = npcTextFields({
      name: "Garde",
      abilities: [{ name: "Mur", description: "Boucliers" }],
      weapons: [{ name: "Épée" }],
      equipment: ["Cor"],
      notes: { en: "Flees" },
      talents: [{ note: "Oui" }, {}],
    });
    expect(fields.map((f) => [f.path, f.text])).toEqual([
      ["name", "Garde"],
      ["talents.0.note", "Oui"],
      ["abilities.0.name", "Mur"],
      ["abilities.0.description", "Boucliers"],
      ["weapons.0.name", "Épée"],
      ["equipment.0", "Cor"],
      ["notes", { en: "Flees" }],
    ]);
    expect(markupPaths(fields)).toEqual([
      "talents.0.note",
      "abilities.0.name",
      "abilities.0.description",
      "equipment.0",
      "notes",
    ]);
  });

  it("skips an NPC's missing notes", () => {
    const fields = npcTextFields({
      name: "Garde",
      abilities: [],
      weapons: [],
      equipment: [],
      talents: [],
    });
    expect(fields.map((f) => f.path)).toEqual(["name"]);
  });

  it("gives Rule markup to a talent's description only", () => {
    const fields = talentTextFields({ name: "Grit", description: "Tough" });
    expect(fields.map((f) => [f.path, f.text])).toEqual([
      ["name", "Grit"],
      ["description", "Tough"],
    ]);
    expect(markupPaths(fields)).toEqual(["description"]);
  });

  it("lists a rule's name, and its description in Rule markup", () => {
    const fields = ruleTextFields({ name: "Couché", description: "Au sol" });
    expect(fields.map((f) => f.path)).toEqual(["name", "description"]);
    expect(markupPaths(fields)).toEqual(["description"]);
  });

  it("lists a Skill's description only when it has one", () => {
    expect(skillTextFields({ name: "Vigilance" }).map((f) => f.path)).toEqual([
      "name",
    ]);
    const full = skillTextFields({ name: "Vigilance", description: "Garde" });
    expect(full.map((f) => f.path)).toEqual(["name", "description"]);
    expect(markupPaths(full)).toEqual(["description"]);
  });

  it("lists an Illustration's title", () => {
    const fields = illustrationTextFields({ title: "Carte" });
    expect(fields).toEqual([{ path: "title", text: "Carte", markup: false }]);
  });
  it("reads both languages of the markup fields only", () => {
    const fields = talentTextFields({
      name: { fr: "[[ignore:fr]]", en: "[[ignore:en]]" },
      description: { fr: "[[states:prone]]", en: "[[talents:grit|Grit]]" },
    });
    expect(markupTexts(fields)).toEqual([
      "[[states:prone]]",
      "[[talents:grit|Grit]]",
    ]);
  });
});
