import { z } from "zod";
import { freeTextSchema } from "./free-text.ts";
import { officialBookSchema } from "./official/books.ts";
import { characteristicsSchema } from "./npc-schema.ts";
import { ruleIdSchema } from "./rule-schema.ts";
import { schemaKey } from "./schema-key.ts";

/** A characteristic by id; the interface catalog labels it. */
export const characteristicSchema = characteristicsSchema.keyof();

/**
 * A Skill, Official (in the code) or Custom (`common/skills.json`, ADR 0005).
 * Official Skills always name their book in `source` and carry a bilingual
 * `description`; Custom ones may omit both.
 */
export const skillEntrySchema = z.object({
  id: ruleIdSchema,
  name: freeTextSchema,
  characteristic: characteristicSchema,
  description: freeTextSchema.optional(),
  source: officialBookSchema.optional(),
});

/**
 * `common/skills.json` (Custom Skills), with each entry left unparsed so that a bad Skill
 * costs only itself.
 */
export const skillFileShellSchema = z.object({
  ...schemaKey,
  entries: z.array(z.unknown()),
});

/** The same file with every Custom Skill checked: what authors write. */
export const skillFileSchema = skillFileShellSchema.extend({
  entries: z.array(skillEntrySchema),
});

export type Characteristic = z.infer<typeof characteristicSchema>;
export type SkillEntry = z.infer<typeof skillEntrySchema>;
export type SkillFile = z.infer<typeof skillFileSchema>;
