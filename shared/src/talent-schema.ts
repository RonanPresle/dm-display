import { z } from "zod";
import { freeTextSchema } from "./free-text.ts";
import { schemaKey } from "./schema-key.ts";

const text = z.string().trim().min(1);

export const talentIdSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9][a-z0-9_-]*$/, "Must be a lowercase slug");

export const talentActivationSchema = z.enum([
  "passive",
  "active-action",
  "active-maneuver",
  "active-incidental",
  "active-incidental-out-of-turn",
]);

export const talentSchema = z.object({
  id: talentIdSchema,
  tier: z.number().int().min(1).max(5),
  activation: talentActivationSchema,
  ranked: z.boolean(),
  source: text.optional(),
  name: freeTextSchema,
  description: freeTextSchema,
});

export const talentRecordSchema = talentSchema.extend({
  isCustom: z.boolean(),
});

/**
 * A talent file, with each entry left unparsed so that a bad talent costs
 * only itself.
 */
export const talentFileShellSchema = z.object({
  ...schemaKey,
  entries: z.array(z.unknown()),
});

/** The same file with every talent checked: what authors write. */
export const talentFileSchema = talentFileShellSchema.extend({
  entries: z.array(talentSchema),
});

export type TalentId = z.infer<typeof talentIdSchema>;
export type TalentActivation = z.infer<typeof talentActivationSchema>;
export type Talent = z.infer<typeof talentSchema>;
export type TalentRecord = z.infer<typeof talentRecordSchema>;
export type TalentFile = z.infer<typeof talentFileSchema>;
