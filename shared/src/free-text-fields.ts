import { bothTexts, type FreeText } from "./free-text.ts";
import type { Npc } from "./npc-schema.ts";

/**
 * One free text of an item: its path inside the item, and whether it is
 * written in Rule markup (docs/rules-and-markup.md). Translation coverage reads
 * every field; Reference extraction reads the markup ones.
 */
export type FreeTextField = { path: string; text: FreeText; markup: boolean };

const field = (path: string, text: FreeText, markup: boolean) => ({
  path,
  text,
  markup,
});
const optional = (
  path: string,
  text: FreeText | undefined,
  markup: boolean,
): FreeTextField[] => (text === undefined ? [] : [field(path, text, markup)]);

/** The free-text parts of an NPC: the fields below, read by shape. */
export type NpcText = Pick<
  Npc,
  "name" | "abilities" | "equipment" | "notes"
> & {
  weapons: readonly Pick<Npc["weapons"][number], "name">[];
  talents: readonly Pick<Npc["talents"][number], "note">[];
};

/** Every NPC free text, in file order; name and weapon names carry no markup. */
export const npcTextFields = (npc: NpcText): FreeTextField[] => [
  field("name", npc.name, false),
  ...npc.talents.flatMap((t, i) => optional(`talents.${i}.note`, t.note, true)),
  ...npc.abilities.flatMap((a, i) => [
    field(`abilities.${i}.name`, a.name, true),
    field(`abilities.${i}.description`, a.description, true),
  ]),
  ...npc.weapons.map((w, i) => field(`weapons.${i}.name`, w.name, false)),
  ...npc.equipment.map((e, i) => field(`equipment.${i}`, e, true)),
  ...optional("notes", npc.notes, true),
];

type Named = { name: FreeText; description: FreeText };

/** A talent's name, and its description in Rule markup. */
export const talentTextFields = (t: Named): FreeTextField[] => [
  field("name", t.name, false),
  field("description", t.description, true),
];

/** A state's or quality's name, and its description in Rule markup. */
export const ruleTextFields = (r: Named): FreeTextField[] => [
  field("name", r.name, false),
  field("description", r.description, true),
];

/** A Skill's name, and its description in Rule markup when it has one. */
export const skillTextFields = (s: {
  name: FreeText;
  description?: FreeText | undefined;
}): FreeTextField[] => [
  field("name", s.name, false),
  ...optional("description", s.description, true),
];

/** An Illustration's title. */
export const illustrationTextFields = (i: {
  title: FreeText;
}): FreeTextField[] => [field("title", i.title, false)];

/** The texts of the fields written in Rule markup, every language. */
export const markupTexts = (fields: readonly FreeTextField[]): string[] =>
  fields.filter((f) => f.markup).flatMap((f) => bothTexts(f.text));
