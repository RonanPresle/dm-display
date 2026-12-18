import { z } from "zod";
import { validationWarningSchema } from "./api-types.ts";
import { translationReportSchema } from "./translation-coverage.ts";

/** What `validate:illustrations --json` prints. */
export const illustrationReportSchema = z.object({
  valid: z.boolean(),
  illustrations: z.array(
    z.object({
      id: z.string(),
      world: z.string().nullable(),
      unresolvable: z.boolean(),
    }),
  ),
  warnings: z.array(validationWarningSchema),
  translations: translationReportSchema,
});

export type IllustrationReport = z.infer<typeof illustrationReportSchema>;
