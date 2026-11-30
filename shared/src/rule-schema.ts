import { z } from "zod";

const ruleSlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9][a-z0-9_-]*$/, "Must be a lowercase slug");

export const ruleIdSchema = ruleSlugSchema;
export const ruleTypeSchema = ruleSlugSchema;
export const ruleEntrySchema = z.object({
  id: ruleIdSchema,
  name: z.string().trim(),
  description: z.string().trim(),
});

export type RuleId = z.infer<typeof ruleIdSchema>;
export type RuleType = z.infer<typeof ruleTypeSchema>;
export type RuleEntry = z.infer<typeof ruleEntrySchema>;
