import { z } from "zod";

const text = z.string().trim().min(1);

/** Free text (ADR 0003): a French string, or `{ fr, en }` with at least one. */
export const freeTextSchema = z.union([
  text,
  z
    .object({ fr: text.optional(), en: text.optional() })
    .refine((t) => t.fr !== undefined || t.en !== undefined),
]);

/** Difficulty of the check to heal a Critical injury (CRB p. 115). */
export const criticalInjurySeveritySchema = z.enum([
  "easy",
  "average",
  "hard",
  "daunting",
]);

export const criticalInjurySchema = z.object({
  min: z.number().int().min(1),
  max: z.number().int().optional(),
  name: freeTextSchema,
  description: freeTextSchema,
  severity: criticalInjurySeveritySchema.optional(),
});

/**
 * Rows run from 1 with no gap or overlap; only the last may omit `max`,
 * shown as open-ended (`151+`), and only that open-ended row may omit
 * `severity` (death cannot be healed) (#189, #255).
 */
function contiguousRanges(
  { entries }: { entries: CriticalInjury[] },
  ctx: z.RefinementCtx,
) {
  const issue = (i: number, key: string, message: string, params: object) =>
    ctx.addIssue({
      code: "custom",
      path: ["entries", i, key],
      message,
      params,
    });
  let expected = 1;
  const last = entries.length - 1;
  entries.forEach(({ min, max, severity }, i) => {
    if (min !== expected)
      issue(i, "min", `Row must start at ${expected}`, {
        code: "criticalInjuryRangeGap",
        expected,
      });
    if (max === undefined && i < last)
      issue(i, "max", "Only the last row may omit max", {
        code: "criticalInjuryOpenRange",
      });
    if (max !== undefined && max < min)
      issue(i, "max", "max must not be below min", {
        code: "criticalInjuryRangeOrder",
      });
    if (severity === undefined && !(i === last && max === undefined))
      issue(i, "severity", "Only the open-ended last row may omit severity", {
        code: "criticalInjurySeverityMissing",
      });
    expected = Math.max(min, max ?? min) + 1;
  });
}

/** `common/rules/critical-injuries.json`: the d100 table (CRB p. 115). */
export const criticalInjuryTableSchema = z
  .object({ entries: z.array(criticalInjurySchema) })
  .superRefine(contiguousRanges);

export type FreeText = z.infer<typeof freeTextSchema>;
export type CriticalInjurySeverity = z.infer<
  typeof criticalInjurySeveritySchema
>;
export type CriticalInjury = z.infer<typeof criticalInjurySchema>;
export type CriticalInjuryTable = z.infer<typeof criticalInjuryTableSchema>;
