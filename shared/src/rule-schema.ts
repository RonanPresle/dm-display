import { z } from "zod";

const text = z.string().trim().min(1);
const ruleSlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9][a-z0-9_-]*$/, "Must be a lowercase slug");

export const ruleIdSchema = ruleSlugSchema;
export const ruleTypeSchema = ruleSlugSchema;
export const ruleEntrySchema = z.object({
  id: ruleIdSchema,
  name: text,
  description: text,
});
function rejectDuplicateIds(
  { entries }: { entries: RuleEntry[] },
  ctx: z.RefinementCtx,
) {
  const seen = new Set<string>();
  entries.forEach((entry, i) => {
    if (seen.has(entry.id)) {
      ctx.addIssue({
        code: "custom",
        path: ["entries", i, "id"],
        message: `Duplicate rule id "${entry.id}"`,
      });
    } else {
      seen.add(entry.id);
    }
  });
}

export const ruleFileSchema = z
  .object({
    label: text.optional(),
    entries: z.array(ruleEntrySchema),
  })
  .superRefine(rejectDuplicateIds);
export const ruleCategorySchema = z
  .object({
    type: ruleTypeSchema,
    label: text,
    entries: z.array(ruleEntrySchema),
  })
  .superRefine(rejectDuplicateIds);
export const sharedRulesSchema = z.record(ruleTypeSchema, ruleCategorySchema);

export function formatDefaultRuleLabel(type: string): string {
  return type
    .trim()
    .split(/[-_]+/)
    .filter(Boolean)
    .map((w) => w[0]!.toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

export type RuleId = z.infer<typeof ruleIdSchema>;
export type RuleType = z.infer<typeof ruleTypeSchema>;
export type RuleEntry = z.infer<typeof ruleEntrySchema>;
export type RuleFile = z.infer<typeof ruleFileSchema>;
export type RuleCategory = z.infer<typeof ruleCategorySchema>;
export type SharedRules = z.infer<typeof sharedRulesSchema>;
