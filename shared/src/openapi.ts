/**
 * The API contract (ADR 0006): every operation, with the zod schemas as the
 * bodies. `pnpm generate:openapi` writes it to `openapi.json`. Not part of the
 * package's barrel, so the web app does not bundle it.
 */
import { z } from "zod";
import { createDocument, type ZodOpenApiResponseObject } from "zod-openapi";
import {
  apiErrorResponseSchema,
  apiIllustrationResponseSchema,
  apiNpcResponseSchema,
  apiQualityResponseSchema,
  apiSkillResponseSchema,
  apiStateResponseSchema,
  apiTalentResponseSchema,
  apiIllustrationsResponseSchema,
  apiMusicResponseSchema,
  apiNpcsResponseSchema,
  apiRulesResponseSchema,
  apiScenarioResponseSchema,
  apiSkillsResponseSchema,
  apiTalentsResponseSchema,
  apiWorldsResponseSchema,
  validationWarningSchema,
} from "./api-types.ts";
import { freeTextSchema } from "./free-text.ts";
import { IMAGE_TYPES } from "./image-types.ts";
import { translationReportSchema } from "./translation-coverage.ts";

const json = (description: string, schema: z.ZodType) => ({
  description,
  content: { "application/json": { schema } },
});

const ERRORS = {
  400: "A path segment is unsafe (`invalidPath`).",
  403: "The file is outside DATA_DIR or cannot be read (`forbidden`).",
  404: "No such file (`notFound`).",
  415: "Not an image type (`unsupportedMediaType`).",
  500: "Unexpected failure (`internalError`).",
  503: "DATA_DIR is not configured or cannot be opened.",
};
const errors = (...statuses: (keyof typeof ERRORS)[]) =>
  Object.fromEntries(
    statuses.map((s) => [s, json(ERRORS[s], apiErrorResponseSchema)]),
  );

/** A GET of one collection: a read view of DATA_DIR. */
const view = <Id extends string>(
  operationId: Id,
  summary: string,
  body: z.ZodType,
) => ({
  get: {
    operationId,
    summary,
    responses: { 200: json(summary, body), ...errors(500, 503) },
  },
});

const world = z.string().meta({ description: "A World: its folder's name." });

const etag = z.object({
  ETag: z.string().optional().meta({
    description: "A strong ETag of the stored entry; none for Official ones.",
  }),
});

/** A GET of one entry, at the URL named after its Reference type. */
const entryGet = <Id extends string>(
  operationId: Id,
  summary: string,
  path: z.ZodObject,
  body: z.ZodType,
) => ({
  get: {
    operationId,
    summary,
    requestParams: { path },
    responses: {
      200: { ...json(summary, body), headers: etag },
      ...errors(400, 404, 500, 503),
    },
  },
});

const id = z.string().meta({ description: "The entry's id." });
const stem = z.string().meta({ description: "An NPC file, without `.json`." });

/** The path parameters, which the server parses its requests with. */
export const worldParams = z.object({ world });
export const entryParams = z.object({ id });
export const npcParams = z.object({ world, stem });

const validators = z.object({ ETag: z.string(), "Last-Modified": z.string() });
const image: ZodOpenApiResponseObject = {
  description: "The image's bytes.",
  headers: validators,
  content: Object.fromEntries(
    [...new Set(Object.values(IMAGE_TYPES))].map((type) => [
      type,
      { schema: { type: "string", format: "binary" } },
    ]),
  ),
};

/** A GET of one image under a scope's `images/` folder. */
const imageGet = <Id extends string>(
  operationId: Id,
  scope: z.ZodRawShape,
) => ({
  get: {
    operationId,
    summary: "An image",
    requestParams: {
      path: z.object({
        ...scope,
        path: z.string().meta({
          description: "The path under `images/`; it may hold `/`.",
        }),
      }),
      header: z.object({
        "If-None-Match": z.string().optional(),
        "If-Modified-Since": z.string().optional(),
      }),
    },
    responses: {
      200: image,
      304: { description: "Not modified.", headers: validators },
      ...errors(400, 403, 404, 415, 500, 503),
    },
  },
});

export const API_PATHS = {
  "/api/worlds": view("listWorlds", "Every World", apiWorldsResponseSchema),
  "/api/skills": view("listSkills", "Every Skill", apiSkillsResponseSchema),
  "/api/rules": view("listRules", "The Rules", apiRulesResponseSchema),
  "/api/talents": view("listTalents", "Every talent", apiTalentsResponseSchema),
  "/api/npcs": view("listNpcs", "Every NPC", apiNpcsResponseSchema),
  "/api/music": view("listMusic", "Every track", apiMusicResponseSchema),
  "/api/illustrations": view(
    "listIllustrations",
    "Every Illustration",
    apiIllustrationsResponseSchema,
  ),
  "/api/translations": view(
    "getTranslationReport",
    "The Translation coverage",
    translationReportSchema,
  ),
  "/api/talents/{id}": entryGet(
    "getTalent",
    "A talent",
    entryParams,
    apiTalentResponseSchema,
  ),
  "/api/skills/{id}": entryGet(
    "getSkill",
    "A Skill",
    entryParams,
    apiSkillResponseSchema,
  ),
  "/api/states/{id}": entryGet(
    "getState",
    "A state",
    entryParams,
    apiStateResponseSchema,
  ),
  "/api/qualities/{id}": entryGet(
    "getQuality",
    "A quality",
    entryParams,
    apiQualityResponseSchema,
  ),
  "/api/illustrations/{id}": entryGet(
    "getIllustration",
    "An Illustration",
    entryParams,
    apiIllustrationResponseSchema,
  ),
  "/api/worlds/{world}/npcs/{stem}": entryGet(
    "getNpc",
    "An NPC",
    npcParams,
    apiNpcResponseSchema,
  ),
  "/api/worlds/{world}/scenario": {
    get: {
      operationId: "getScenario" as const,
      summary: "A World's Scenario",
      requestParams: { path: worldParams },
      responses: {
        200: json("A World's Scenario", apiScenarioResponseSchema),
        ...errors(400, 403, 404, 500, 503),
      },
    },
  },
  "/api/common/images/{path}": imageGet("getCommonImage", {}),
  "/api/worlds/{world}/images/{path}": imageGet("getWorldImage", { world }),
};

type OperationsOf<Item> = Item extends unknown ? Item[keyof Item] : never;
type IdOf<Operation> = Operation extends { operationId: infer Id } ? Id : never;

/** Every `operationId` above: the server has one handler for each (ADR 0007). */
export type OperationId = IdOf<
  OperationsOf<(typeof API_PATHS)[keyof typeof API_PATHS]>
>;

export const openApiDocument = () =>
  createDocument({
    openapi: "3.1.0",
    info: { title: "dm-display", version: "1.0.0" },
    paths: API_PATHS,
    components: {
      schemas: {
        ApiError: apiErrorResponseSchema,
        FreeText: freeTextSchema,
        ValidationWarning: validationWarningSchema,
      },
    },
  });

/** `openapi.json` as committed. */
export const openApiText = (): string =>
  `${JSON.stringify(openApiDocument(), null, 2)}\n`;
