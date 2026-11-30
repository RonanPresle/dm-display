import { z } from "zod";
import { npcSchema } from "./npc-schema.ts";

export const npcRecordSchema = npcSchema.extend({
  id: z.string(),
  world: z.string(),
  filename: z.string(),
});
export const worldSummarySchema = z.object({
  name: z.string(),
  hasScenario: z.boolean(),
});
export const validationWarningSchema = z.object({
  world: z.string(),
  filename: z.string(),
  message: z.string(),
});
export const apiDataResponseSchema = z.object({
  worlds: z.array(worldSummarySchema),
  npcs: z.array(npcRecordSchema),
  rules: z.unknown(),
  warnings: z.array(validationWarningSchema),
});

export type NpcRecord = z.infer<typeof npcRecordSchema>;
export type WorldSummary = z.infer<typeof worldSummarySchema>;
export type ValidationWarning = z.infer<typeof validationWarningSchema>;
export type ApiDataResponse = {
  worlds: WorldSummary[];
  npcs: NpcRecord[];
  warnings: ValidationWarning[];
};
export type ApiErrorResponse = { error: string };
