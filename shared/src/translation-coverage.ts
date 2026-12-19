import { z } from "zod";
import type { ApiRulesResponse } from "./api-types.ts";
import {
  illustrationTextFields,
  npcTextFields,
  ruleTextFields,
  skillTextFields,
  talentTextFields,
  type FreeTextField,
  type NpcText,
} from "./free-text-fields.ts";
import { englishText, frenchText, type FreeText } from "./free-text.ts";
import type { RuleEntry } from "./rule-schema.ts";
import type { SkillEntry } from "./skill-schema.ts";
import type { Talent } from "./talent-schema.ts";

/** Resources holding free text, in report order. */
export const translatedResourceSchema = z.enum([
  "talents",
  "rules",
  "skills",
  "npcs",
  "illustrations",
]);

const missingFieldSchema = z.object({ path: z.string(), fr: z.string() });
/** An item with French text and no English: its own result kind (ADR 0003). */
export const missingTranslationSchema = z.object({
  resource: translatedResourceSchema,
  file: z.string(),
  name: z.string(),
  fields: z.array(missingFieldSchema),
});
const resourceCoverageSchema = z.object({
  resource: translatedResourceSchema,
  translated: z.number(),
  total: z.number(),
});
/** What `validate:translations --json` prints. */
export const translationReportSchema = z.object({
  complete: z.boolean(),
  coverage: z.array(resourceCoverageSchema),
  missing: z.array(missingTranslationSchema),
});

export type TranslatedResource = z.infer<typeof translatedResourceSchema>;
export type MissingTranslation = z.infer<typeof missingTranslationSchema>;
export type ResourceCoverage = z.infer<typeof resourceCoverageSchema>;
export type TranslationReport = z.infer<typeof translationReportSchema>;

/** An item's free-text fields, by path (`<item>.<field>`), and where it lives. */
export type Translatable = {
  resource: TranslatedResource;
  file: string;
  name: string;
  fields: [path: string, text: FreeText][];
};

/** The name shown for an item: its French text, else English, else `fallback`. */
const nameOf = (t: FreeText, fallback: string) =>
  frenchText(t) ?? englishText(t) ?? fallback;

/** The item's fields, each path prefixed with `prefix` when given. */
const fieldsOf = (
  fields: FreeTextField[],
  prefix?: string,
): Translatable["fields"] =>
  fields.map((f) => [
    prefix === undefined ? f.path : `${prefix}.${f.path}`,
    f.text,
  ]);

/** The fixed rule files' entries; `dir` is the rules folder, e.g. `common/rules`. */
export function ruleTranslatables(
  rules: Pick<ApiRulesResponse, "states" | "qualities">,
  dir: string,
): Translatable[] {
  const fixed = (stem: string, entries: RuleEntry[]) =>
    entries.map((e): Translatable => ({
      resource: "rules",
      file: `${dir}/${stem}.json`,
      name: nameOf(e.name, e.id),
      fields: fieldsOf(ruleTextFields(e), e.id),
    }));
  return [
    ...fixed("states", rules.states),
    ...fixed("qualities", rules.qualities),
  ];
}

/** Every talent, with the file `fileOf` says it comes from. */
export const talentTranslatables = <T extends Talent>(
  talents: readonly T[],
  fileOf: (talent: T) => string,
): Translatable[] =>
  talents.map((t) => ({
    resource: "talents",
    file: fileOf(t),
    name: nameOf(t.name, t.id),
    fields: fieldsOf(talentTextFields(t), t.id),
  }));

/** Every Custom Skill's name and description; `file` is `common/skills.json`. */
export const skillTranslatables = (
  skills: readonly SkillEntry[],
  file: string,
): Translatable[] =>
  skills.map((s) => ({
    resource: "skills",
    file,
    name: nameOf(s.name, s.id),
    fields: fieldsOf(skillTextFields(s), s.id),
  }));

/** Every Illustration's title; `catalog` is the file it is written in. */
export const illustrationTranslatables = (
  illustrations: readonly { id: string; title: FreeText; catalog: string }[],
): Translatable[] =>
  illustrations.map((i) => ({
    resource: "illustrations",
    file: i.catalog,
    name: nameOf(i.title, i.id),
    fields: fieldsOf(illustrationTextFields(i), i.id),
  }));

/** Every NPC's free text; `fileOf` says which file the NPC comes from. */
export const npcTranslatables = <N extends NpcText>(
  npcs: readonly N[],
  fileOf: (npc: N) => string,
): Translatable[] =>
  npcs.map((npc) => ({
    resource: "npcs",
    file: fileOf(npc),
    name: nameOf(npc.name, ""),
    fields: fieldsOf(npcTextFields(npc)),
  }));

/**
 * Coverage of free text: a field counts when it holds French, and is
 * translated when it also holds English. English-only text is not counted.
 */
export function translationReport(
  items: readonly Translatable[],
): TranslationReport {
  const coverage = translatedResourceSchema.options.map((resource) => ({
    resource,
    translated: 0,
    total: 0,
  }));
  const missing: MissingTranslation[] = [];
  for (const { fields, ...it } of items) {
    const counts = coverage.find((c) => c.resource === it.resource);
    if (!counts) continue;
    const untranslated: MissingTranslation["fields"] = [];
    for (const [path, text] of fields) {
      const fr = frenchText(text);
      if (fr === undefined) continue;
      counts.total++;
      if (englishText(text) === undefined) untranslated.push({ path, fr });
      else counts.translated++;
    }
    if (untranslated.length) missing.push({ ...it, fields: untranslated });
  }
  return { complete: missing.length === 0, coverage, missing };
}
