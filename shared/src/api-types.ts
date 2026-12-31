import { z } from "zod";
import { freeTextSchema } from "./free-text.ts";
import {
  ILLUSTRATION_CATEGORIES,
  illustrationEntrySchema,
  illustrationIdSchema,
} from "./illustration-schema.ts";
import { criticalInjurySchema } from "./critical-injury-schema.ts";
import { musicTrackSchema, trackListSchema } from "./music-schema.ts";
import { npcSchema } from "./npc-schema.ts";
import { ruleEntrySchema } from "./rule-schema.ts";
import { skillEntrySchema } from "./skill-schema.ts";
import { talentRecordSchema, talentSchema } from "./talent-schema.ts";

const str = z.string();
// `code` stays a plain string: the server may be newer than the web app.
const coded = { code: str, params: z.record(str, z.union([str, z.number()])) };
export const validationWarningSchema = z.object({ path: str, ...coded });
const apiErrorSchema = z.object(coded);
const worldSummarySchema = z.object({ name: str, hasScenario: z.boolean() });
const npcRecordSchema = npcSchema.extend({
  id: str,
  world: str,
  filename: str,
});
export const apiMusicResponseSchema = z.object({
  tracks: z.array(musicTrackSchema),
  warnings: z.array(validationWarningSchema),
});
export const apiWorldsResponseSchema = z.object({
  worlds: z.array(worldSummarySchema),
  warnings: z.array(validationWarningSchema),
});
/** The fixed rule files of `common/rules/` (#189). */
export const apiRulesResponseSchema = z.object({
  states: z.array(ruleEntrySchema),
  qualities: z.array(ruleEntrySchema),
  criticalInjuries: z.array(criticalInjurySchema),
  warnings: z.array(validationWarningSchema),
});
/** Official talents, then those of `common/talents.json`, with their warnings. */
export const apiTalentsResponseSchema = z.object({
  talents: z.array(talentRecordSchema),
  warnings: z.array(validationWarningSchema),
});
/** The Skills of `common/skills.json`, with their warnings. */
export const apiSkillsResponseSchema = z.object({
  skills: z.array(skillEntrySchema),
  warnings: z.array(validationWarningSchema),
});
/**
 * Every Illustration, flat across scopes (`world` is null for Common). The
 * server builds `url`; the file name never crosses the API (#397).
 */
export const apiIllustrationsResponseSchema = z.object({
  illustrations: z.array(
    z.object({
      id: illustrationIdSchema,
      world: str.nullable(),
      url: str,
      title: freeTextSchema,
      category: z.enum(ILLUSTRATION_CATEGORIES),
    }),
  ),
  warnings: z.array(validationWarningSchema),
});
/** Every World's NPCs, each carrying its `world`, with their warnings. */
export const apiNpcsResponseSchema = z.object({
  npcs: z.array(npcRecordSchema),
  warnings: z.array(validationWarningSchema),
});
/** A World's Scenario: its Markdown, with the warnings of its references. */
export const apiScenarioResponseSchema = z.object({
  scenario: z.object({ markdown: str }),
  warnings: z.array(validationWarningSchema),
});
/** A single entry, in its data-file shape, with the warnings of it alone. */
const entryResponse = <Shape extends z.ZodRawShape>(entity: Shape) =>
  z.object({ ...entity, warnings: z.array(validationWarningSchema) });
export const apiTalentResponseSchema = entryResponse({ talent: talentSchema });
export const apiSkillResponseSchema = entryResponse({
  skill: skillEntrySchema,
});
export const apiStateResponseSchema = entryResponse({ state: ruleEntrySchema });
export const apiQualityResponseSchema = entryResponse({
  quality: ruleEntrySchema,
});
/** An Illustration's catalog entry, and its World (null for Common). */
export const apiIllustrationResponseSchema = entryResponse({
  illustration: illustrationEntrySchema.extend({ world: str.nullable() }),
});
export const apiNpcResponseSchema = entryResponse({ npc: npcSchema });
/** A scope's whole track list, in its data-file shape. */
export const apiTrackListResponseSchema = entryResponse({
  music: trackListSchema,
});
/** An image as created: its path under the scope's `images/`. */
export const apiImageResponseSchema = z.object({ path: str });
/** Every API error body (ADR 0003): a code from `ERROR_CODES`, never text. */
export const apiErrorResponseSchema = z.object({ error: apiErrorSchema });

/**
 * A refused write; `issues` come with `invalidBody` and a refused image,
 * `path` a JSON Pointer.
 */
export const apiWriteErrorResponseSchema = apiErrorResponseSchema.extend({
  issues: z.array(validationWarningSchema).optional(),
});

export type NpcRecord = z.infer<typeof npcRecordSchema>;
export type WorldSummary = z.infer<typeof worldSummarySchema>;
export type ValidationWarning = z.infer<typeof validationWarningSchema>;
export type ApiMusicResponse = z.infer<typeof apiMusicResponseSchema>;
export type ApiWorldsResponse = z.infer<typeof apiWorldsResponseSchema>;
export type ApiRulesResponse = z.infer<typeof apiRulesResponseSchema>;
export type ApiTalentsResponse = z.infer<typeof apiTalentsResponseSchema>;
export type ApiSkillsResponse = z.infer<typeof apiSkillsResponseSchema>;
export type ApiIllustrationsResponse = z.infer<
  typeof apiIllustrationsResponseSchema
>;
export type ApiNpcsResponse = z.infer<typeof apiNpcsResponseSchema>;
export type ApiTrackListResponse = z.infer<typeof apiTrackListResponseSchema>;
export type ApiScenarioResponse = z.infer<typeof apiScenarioResponseSchema>;
export type ApiTalentResponse = z.infer<typeof apiTalentResponseSchema>;
export type ApiSkillResponse = z.infer<typeof apiSkillResponseSchema>;
export type ApiStateResponse = z.infer<typeof apiStateResponseSchema>;
export type ApiQualityResponse = z.infer<typeof apiQualityResponseSchema>;
export type ApiIllustrationResponse = z.infer<
  typeof apiIllustrationResponseSchema
>;
export type ApiNpcResponse = z.infer<typeof apiNpcResponseSchema>;
export type ApiImageResponse = z.infer<typeof apiImageResponseSchema>;
export type ApiError = z.infer<typeof apiErrorSchema>;
export type ApiErrorResponse = z.infer<typeof apiErrorResponseSchema>;
export type ApiWriteErrorResponse = z.infer<typeof apiWriteErrorResponseSchema>;
