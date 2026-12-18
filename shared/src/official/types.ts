import { z } from "zod";
import { officialBookSchema } from "./books.ts";
import { skillEntrySchema } from "../skill-schema.ts";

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
