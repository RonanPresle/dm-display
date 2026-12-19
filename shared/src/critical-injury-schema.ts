import { z } from "zod";
import { freeTextSchema } from "./free-text.ts";
import { officialBookSchema } from "./official/books.ts";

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
  /** The book of an Official row (ADR 0005). */
  source: officialBookSchema.optional(),
});

/**
 * What is wrong with a table's ranges: rows run from 1 with no gap or
 * overlap; only the last may omit `max`, shown as open-ended (`151+`), and
 * only that open-ended row may omit `severity` (death cannot be healed).
 * Empty when the table is sound; the integrity test of the Official table
 * uses it.
 */
export function criticalInjuryRangeProblems(
  entries: readonly CriticalInjury[],
): string[] {
  const problems: string[] = [];
  let expected = 1;
  const last = entries.length - 1;
  entries.forEach(({ min, max, severity }, i) => {
    if (min !== expected) problems.push(`row ${i}: must start at ${expected}`);
    if (max === undefined && i < last)
      problems.push(`row ${i}: only the last row may omit max`);
    if (max !== undefined && max < min)
      problems.push(`row ${i}: max is below min`);
    if (severity === undefined && !(i === last && max === undefined))
      problems.push(`row ${i}: only the open-ended last row may omit severity`);
    expected = Math.max(min, max ?? min) + 1;
  });
  return problems;
}

export type CriticalInjurySeverity = z.infer<
  typeof criticalInjurySeveritySchema
>;
export type CriticalInjury = z.infer<typeof criticalInjurySchema>;
