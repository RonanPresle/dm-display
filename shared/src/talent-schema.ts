import { z } from "zod";

export const talentIdSchema = z.string().trim().toLowerCase();

export type TalentId = z.infer<typeof talentIdSchema>;
