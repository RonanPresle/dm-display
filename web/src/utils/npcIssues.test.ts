import { describe, expect, it } from "vitest";
import { CATALOGS } from "../i18n/catalog";
import { newNpcDraft, type NpcDraft } from "./npcDraft";
import { labelledRefusal } from "./npcIssues";

const draft: NpcDraft = {
  ...newNpcDraft("eldoria"),
  abilities: [
    { key: 0, name: { fr: "", en: "" }, text: { fr: "", en: "" } },
    { key: 1, name: { fr: "Allonge", en: "" }, text: { fr: "", en: "" } },
    { key: 2, name: { fr: "", en: "" }, text: { fr: "Tient.", en: "" } },
  ],
};

/** The name the refusal gives the field at the dotted path `field`. */
const label = (field: string, language: "fr" | "en" = "fr") => {
  const refusal = labelledRefusal(
    CATALOGS[language],
    {
      error: { code: "invalidBody", params: {} },
      issues: [{ path: "", code: "invalidField", params: { field } }],
      etag: null,
    },
    draft,
  );
  return refusal?.issues[0]?.params.field;
};

describe("the fields of a refused NPC save", () => {
  it.each([
    ["name", "Nom"],
    ["soak", "Encaissement"],
    ["characteristics.brawn", "Vigueur"],
    ["defense.ranged", "Défense distance"],
    ["skills.1.rank", "Compétences 2 › Rang"],
    // The blank row is not sent: the first one sent is named.
    ["abilities.0.description", "Capacités (Allonge) › Effet"],
    ["abilities.1.name", "Capacités 2 › Nom"],
    ["weapons.0.skill", "Armes 1 › Compétence"],
    ["weapons.0.qualities.1.rating", "Armes 1 › Qualité 2 › Valeur"],
    ["equipment.0", "Équipement 1"],
  ])("names %s in the GM's Language", (field, expected) => {
    expect(label(field)).toBe(expected);
  });

  it("follows the Language", () => {
    expect(label("weapons.0.skill", "en")).toBe("Weapons 1 › Skill");
  });
});
