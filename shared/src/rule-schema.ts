import { z } from "zod";

const ruleSlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9][a-z0-9_-]*$/, "Must be a lowercase slug");

export const ruleIdSchema = ruleSlugSchema;
export const ruleTypeSchema = ruleSlugSchema;

export type RuleId = z.infer<typeof ruleIdSchema>;
export type RuleType = z.infer<typeof ruleTypeSchema>;
