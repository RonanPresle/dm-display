import { z } from "zod";

const ruleSlugSchema = z.string().trim().toLowerCase();

export const ruleIdSchema = ruleSlugSchema;
export const ruleTypeSchema = ruleSlugSchema;

export type RuleId = z.infer<typeof ruleIdSchema>;
export type RuleType = z.infer<typeof ruleTypeSchema>;
