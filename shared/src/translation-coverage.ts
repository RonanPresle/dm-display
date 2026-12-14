import { z } from "zod";
import type { ApiRulesResponse } from "./api-types.ts";
import type { CriticalInjury } from "./critical-injury-schema.ts";
import type { FreeText } from "./free-text.ts";
import type { RuleEntry } from "./rule-schema.ts";
import type { SkillEntry } from "./skill-schema.ts";
import type { Talent } from "./talent-schema.ts";

/** Resources holding free text, in report order. NPCs come later. */
export const translatedResourceSchema = z.enum(["talents", "rules", "skills"]);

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

const frOf = (t: FreeText) => (typeof t === "string" ? t : t.fr);
const enOf = (t: FreeText) => (typeof t === "string" ? undefined : t.en);

type Named = { name: FreeText; description: FreeText };
const item = (
  resource: TranslatedResource,
  file: string,
  key: string,
  e: Named,
): Translatable => ({
  resource,
  file,
  name: frOf(e.name) ?? enOf(e.name) ?? key,
  fields: [
    [`${key}.name`, e.name],
    [`${key}.description`, e.description],
  ],
});

const range = ({ min, max }: CriticalInjury) =>
  max === undefined ? `${min}+` : `${min}-${max}`;

/** The fixed rule files' entries; `dir` is the rules folder, e.g. `common/rules`. */
export function ruleTranslatables(
  rules: Pick<ApiRulesResponse, "states" | "qualities" | "criticalInjuries">,
  dir: string,
): Translatable[] {
  const fixed = (stem: string, entries: RuleEntry[]) =>
    entries.map((e) => item("rules", `${dir}/${stem}.json`, e.id, e));
  return [
    ...fixed("states", rules.states),
    ...fixed("qualities", rules.qualities),
    ...rules.criticalInjuries.map((c) =>
      item("rules", `${dir}/critical-injuries.json`, range(c), c),
    ),
  ];
}

/** Every talent, with the file `fileOf` says it comes from. */
export const talentTranslatables = (
  talents: readonly Talent[],
  fileOf: (id: string) => string,
): Translatable[] => talents.map((t) => item("talents", fileOf(t.id), t.id, t));

/** Every Skill's name; `file` is `common/skills.json`. */
export const skillTranslatables = (
  skills: readonly SkillEntry[],
  file: string,
): Translatable[] =>
  skills.map((s) => ({
    resource: "skills",
    file,
    name: frOf(s.name) ?? enOf(s.name) ?? s.id,
    fields: [[`${s.id}.name`, s.name]],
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
      const fr = frOf(text);
      if (fr === undefined) continue;
      counts.total++;
      if (enOf(text) === undefined) untranslated.push({ path, fr });
      else counts.translated++;
    }
    if (untranslated.length) missing.push({ ...it, fields: untranslated });
  }
  return { complete: missing.length === 0, coverage, missing };
}
