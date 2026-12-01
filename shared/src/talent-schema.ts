import { z } from "zod";

export const talentIdSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9][a-z0-9_-]*$/, "Must be a lowercase slug");

export const talentActivationSchema = z.enum([
  "passive",
  "active-action",
  "active-maneuver",
  "active-incidental",
  "active-incidental-out-of-turn",
]);

export const localizedTalentTextSchema = z.object({
  name: z.string().trim(),
  description: z.string().trim(),
});

export type TalentId = z.infer<typeof talentIdSchema>;
export type TalentActivation = z.infer<typeof talentActivationSchema>;
export type LocalizedTalentText = z.infer<typeof localizedTalentTextSchema>;
