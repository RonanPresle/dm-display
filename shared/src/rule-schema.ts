import { z } from "zod";

const text = z.string().trim().min(1);
const slug = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9][a-z0-9_-]*$/, "Must be a lowercase slug");

export const ruleIdSchema = slug;
export const ruleTypeSchema = slug;
export const ruleEntrySchema = z.object({
  id: ruleIdSchema,
  name: text,
  description: text,
});

function uniqueIds(
  { entries }: { entries: RuleEntry[] },
  ctx: z.RefinementCtx,
) {
  const seen = new Set<string>();
  entries.forEach(({ id }, i) => {
    if (seen.has(id)) {
      ctx.addIssue({
        code: "custom",
        path: ["entries", i, "id"],
        message: `Duplicate rule id "${id}"`,
        params: { code: "duplicateRuleId", id },
      });
    } else seen.add(id);
  });
}

/** A fixed rule file (`states.json`, `qualities.json`); a `label` is ignored. */
export const ruleFileSchema = z
  .object({ entries: z.array(ruleEntrySchema) })
  .superRefine(uniqueIds);
export const ruleCategorySchema = z
  .object({
    type: ruleTypeSchema,
    label: text,
    entries: z.array(ruleEntrySchema),
  })
  .superRefine(uniqueIds);
export const sharedRulesSchema = z.record(ruleTypeSchema, ruleCategorySchema);

export const formatDefaultRuleLabel = (type: string): string =>
  type
    .trim()
    .split(/[-_]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");

export type RuleId = z.infer<typeof ruleIdSchema>;
export type RuleType = z.infer<typeof ruleTypeSchema>;
export type RuleEntry = z.infer<typeof ruleEntrySchema>;
export type RuleFile = z.infer<typeof ruleFileSchema>;
export type RuleCategory = z.infer<typeof ruleCategorySchema>;
export type SharedRules = z.infer<typeof sharedRulesSchema>;
