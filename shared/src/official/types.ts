import { z } from "zod";
import { officialBookSchema } from "./books.ts";
import { criticalInjurySchema } from "../critical-injury-schema.ts";
import { ruleEntrySchema } from "../rule-schema.ts";
import { skillEntrySchema } from "../skill-schema.ts";
import { talentSchema } from "../talent-schema.ts";

/** An Official text: both Languages are required. */
export const bilingualTextSchema = z.object({
  fr: z.string().trim().min(1),
  en: z.string().trim().min(1),
});

export type BilingualText = z.infer<typeof bilingualTextSchema>;

/** An Official Skill: a Skill with both Languages and its book. */
export const officialSkillSchema = skillEntrySchema.extend({
  name: bilingualTextSchema,
  description: bilingualTextSchema,
  source: officialBookSchema,
});

export type OfficialSkill = z.infer<typeof officialSkillSchema>;

/** An Official Rule (state, quality): a Rule with both Languages and its book. */
export const officialRuleSchema = ruleEntrySchema.extend({
  name: bilingualTextSchema,
  description: bilingualTextSchema,
  source: officialBookSchema,
});

export type OfficialRule = z.infer<typeof officialRuleSchema>;

/** An Official talent: a talent with both Languages and its book. */
export const officialTalentSchema = talentSchema.extend({
  name: bilingualTextSchema,
  description: bilingualTextSchema,
  source: officialBookSchema,
});

export type OfficialTalent = z.infer<typeof officialTalentSchema>;

/** An Official Critical Injury row: both Languages and its book. */
export const officialCriticalInjurySchema = criticalInjurySchema.extend({
  name: bilingualTextSchema,
  description: bilingualTextSchema,
  source: officialBookSchema,
});

export type OfficialCriticalInjury = z.infer<
  typeof officialCriticalInjurySchema
>;
