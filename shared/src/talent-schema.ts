import { z } from "zod";

export const talentIdSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9][a-z0-9_-]*$/, "Must be a lowercase slug");

export type TalentId = z.infer<typeof talentIdSchema>;
