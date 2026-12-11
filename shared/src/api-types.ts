import { z } from "zod";
import { musicTrackSchema } from "./music-schema.ts";
import { npcSchema } from "./npc-schema.ts";
import { sharedRulesSchema } from "./rule-schema.ts";
import { talentRecordSchema } from "./talent-schema.ts";

const str = z.string();
// `code` stays a plain string: the server may be newer than the web app.
const validationWarningSchema = z.object({
  path: str,
  code: str,
  params: z.record(str, z.union([str, z.number()])),
});
const worldSummarySchema = z.object({ name: str, hasScenario: z.boolean() });
const npcRecordSchema = npcSchema.extend({
  id: str,
  world: str,
  filename: str,
});
export const apiDataResponseSchema = z.object({
  worlds: z.array(worldSummarySchema),
  npcs: z.array(npcRecordSchema),
  rules: sharedRulesSchema,
  talents: z.array(talentRecordSchema),
  warnings: z.array(validationWarningSchema),
});
export const apiMusicResponseSchema = z.object({
  tracks: z.array(musicTrackSchema),
  warnings: z.array(validationWarningSchema),
});
export const apiErrorResponseSchema = z.object({ error: str });

export type NpcRecord = z.infer<typeof npcRecordSchema>;
export type WorldSummary = z.infer<typeof worldSummarySchema>;
export type ValidationWarning = z.infer<typeof validationWarningSchema>;
export type ApiDataResponse = z.infer<typeof apiDataResponseSchema>;
export type ApiMusicResponse = z.infer<typeof apiMusicResponseSchema>;
export type ApiErrorResponse = z.infer<typeof apiErrorResponseSchema>;
