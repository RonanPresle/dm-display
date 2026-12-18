import { z } from "zod";
import { officialBookSchema } from "./official/books.ts";
import { freeTextSchema } from "./free-text.ts";
import { schemaKey } from "./schema-key.ts";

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
  name: freeTextSchema,
  description: freeTextSchema,
  /** The Official book an entry comes from; Custom entries have none. */
  source: officialBookSchema.optional(),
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
  .object({ ...schemaKey, entries: z.array(ruleEntrySchema) })
  .superRefine(uniqueIds);
export const ruleCategorySchema = z
  .object({
    type: ruleTypeSchema,
    label: text,
    entries: z.array(ruleEntrySchema),
  })
  .superRefine(uniqueIds);
export const sharedRulesSchema = z.record(ruleTypeSchema, ruleCategorySchema);

export type RuleId = z.infer<typeof ruleIdSchema>;
export type RuleType = z.infer<typeof ruleTypeSchema>;
export type RuleEntry = z.infer<typeof ruleEntrySchema>;
export type RuleFile = z.infer<typeof ruleFileSchema>;
export type RuleCategory = z.infer<typeof ruleCategorySchema>;
export type SharedRules = z.infer<typeof sharedRulesSchema>;
