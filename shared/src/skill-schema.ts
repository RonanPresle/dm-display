import { z } from "zod";
import { freeTextSchema } from "./free-text.ts";
import { characteristicsSchema } from "./npc-schema.ts";
import { ruleIdSchema } from "./rule-schema.ts";
import { schemaKey } from "./schema-key.ts";

/** A characteristic by id; the interface catalog labels it. */
export const characteristicSchema = characteristicsSchema.keyof();

/** A Skill of `common/skills.json` (ADR 0003): only Common holds Skills. */
export const skillEntrySchema = z.object({
  id: ruleIdSchema,
  name: freeTextSchema,
  characteristic: characteristicSchema,
});

/**
 * `common/skills.json`, with each entry left unparsed so that a bad Skill
 * costs only itself.
 */
export const skillFileShellSchema = z.object({
  ...schemaKey,
  entries: z.array(z.unknown()),
});

/** The same file with every Skill checked: what authors write. */
export const skillFileSchema = skillFileShellSchema.extend({
  entries: z.array(skillEntrySchema),
});

export type Characteristic = z.infer<typeof characteristicSchema>;
export type SkillEntry = z.infer<typeof skillEntrySchema>;
export type SkillFile = z.infer<typeof skillFileSchema>;
