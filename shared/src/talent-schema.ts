import { z } from "zod";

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

export const localizedTalentTextSchema = z.object({
  name: text,
  description: text,
});

const hasLocale = (t: { fr?: unknown; en?: unknown }) => Boolean(t.fr || t.en);
const localeMsg = {
  message: "Talent must include at least one of fr or en",
  params: { code: "talentWithoutText" },
};

const talentBaseSchema = z.object({
  id: talentIdSchema,
  tier: z.number().int().min(1).max(5),
  activation: talentActivationSchema,
  ranked: z.boolean(),
  source: text.optional(),
  fr: localizedTalentTextSchema.optional(),
  en: localizedTalentTextSchema.optional(),
});

export const talentSchema = talentBaseSchema.refine(hasLocale, localeMsg);

export const talentRecordSchema = talentBaseSchema
  .extend({ isCustom: z.boolean() })
  .refine(hasLocale, localeMsg);

export const talentFileSchema = z.array(talentSchema);

export type TalentId = z.infer<typeof talentIdSchema>;
export type TalentActivation = z.infer<typeof talentActivationSchema>;
export type LocalizedTalentText = z.infer<typeof localizedTalentTextSchema>;
export type Talent = z.infer<typeof talentSchema>;
export type TalentRecord = z.infer<typeof talentRecordSchema>;
export type TalentFile = z.infer<typeof talentFileSchema>;
