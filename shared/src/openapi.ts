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
  apiImageResponseSchema,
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
  apiTrackListResponseSchema,
  apiWorldsResponseSchema,
  apiWriteErrorResponseSchema,
  validationWarningSchema,
} from "./api-types.ts";
import { freeTextSchema } from "./free-text.ts";
import { illustrationEntrySchema } from "./illustration-schema.ts";
import { IMAGE_TYPES } from "./image-types.ts";
import { trackListSchema } from "./music-schema.ts";
import { npcSchema } from "./npc-schema.ts";
import { ruleEntrySchema } from "./rule-schema.ts";
import { skillEntrySchema } from "./skill-schema.ts";
import { talentSchema } from "./talent-schema.ts";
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

const WRITE_ERRORS = {
  400: "An unsafe path (`invalidPath`) or a body failing its schema (`invalidBody`).",
  403: "An Official entry (`officialReadOnly`), or a folder never written through (`forbidden`).",
  404: "No such entry or World (`notFound`).",
  409: "A move to a catalog that has the id (`idTaken`), or a list whose file holds invalid entries (`invalidEntries`).",
  412: "The entry changed since it was read (`preconditionFailed`).",
  415: "Not a JSON body (`unsupportedMediaType`).",
  428: "No `If-Match` (`preconditionRequired`).",
  500: "Unexpected failure (`internalError`).",
  503: ERRORS[503],
};
const writeErrors = (...statuses: (keyof typeof WRITE_ERRORS)[]) =>
  Object.fromEntries(
    statuses.map((s) => [
      s,
      {
        ...json(WRITE_ERRORS[s], apiWriteErrorResponseSchema),
        ...(s === 412 && { headers: etag }),
      },
    ]),
  );

const ifMatch = z.object({
  "If-Match": z.string().meta({ description: "The entry's current ETag." }),
});
const jsonBody = (schema: z.ZodType) => ({
  required: true,
  content: { "application/json": { schema } },
});
const FREE_TEXT =
  "Free text is packed: blank languages are dropped, French alone is a plain string.";

/** The POST of a new entry, on its collection. */
const entryPost = <Id extends string>(
  operationId: Id,
  summary: string,
  body: z.ZodType,
  saved: z.ZodType,
  ...also: (keyof typeof WRITE_ERRORS)[]
) => ({
  operationId,
  summary,
  description: FREE_TEXT,
  requestBody: jsonBody(body),
  responses: {
    201: {
      ...json(summary, saved),
      headers: etag.extend({ Location: z.string() }),
    },
    ...writeErrors(400, 415, 500, 503, ...also),
  },
});

/**
 * How an entry's writes differ: a `scoped` one has a World a PUT can change; a
 * `catalog` one may have an Official twin to refuse.
 */
const entryRequestParams = (kind: "catalog" | "scoped" | "npc") => ({
  path: kind === "npc" ? npcParams : entryParams,
  ...(kind === "scoped" && { query: scopeQuery }),
});

/** The PUT and DELETE of one entry. */
const entryWrites = <Replace extends string, Delete extends string>(
  replaceId: Replace,
  deleteId: Delete,
  noun: string,
  body: z.ZodType,
  saved: z.ZodType,
  kind: "catalog" | "scoped" | "npc",
) => ({
  put: {
    operationId: replaceId,
    summary: `Replace ${noun}`,
    description:
      kind === "scoped"
        ? `${FREE_TEXT} Another \`world\` moves the entry.`
        : FREE_TEXT,
    requestParams: { ...entryRequestParams(kind), header: ifMatch },
    requestBody: jsonBody(body),
    responses: {
      200: { ...json(`${noun}, as saved`, saved), headers: etag },
      ...writeErrors(400, 404, 412, 415, 428, 500, 503),
      ...(kind === "scoped" && writeErrors(409)),
      ...(kind === "catalog" && writeErrors(403)),
    },
  },
  delete: {
    operationId: deleteId,
    summary: `Delete ${noun}`,
    requestParams: { ...entryRequestParams(kind), header: ifMatch },
    responses: {
      204: { description: "Moved to `.trash/`." },
      ...writeErrors(400, 404, 412, 428, 500, 503),
      ...(kind === "catalog" && writeErrors(403)),
    },
  },
});

/** A GET of one entry, at the URL named after its Reference type. */
const entryGet = <Id extends string>(
  operationId: Id,
  summary: string,
  requestParams: { path: z.ZodObject; query?: z.ZodObject },
  body: z.ZodType,
) => ({
  get: {
    operationId,
    summary,
    requestParams,
    responses: {
      200: { ...json(summary, body), headers: etag },
      ...errors(400, 404, 500, 503),
    },
  },
});

const id = z.string().meta({ description: "The entry's id." });
const stem = z.string().meta({ description: "An NPC file, without `.json`." });

/** What `POST` sends: the server picks the id. */
export const newTalentSchema = talentSchema.omit({ id: true });
export const newRuleSchema = ruleEntrySchema.omit({ id: true });
export const newSkillSchema = skillEntrySchema.omit({ id: true });
/** An Illustration as written: its `world` picks the catalog. */
export const illustrationSchema = illustrationEntrySchema.extend({
  world: z.string().nullable(),
});
export const newIllustrationSchema = illustrationSchema.omit({ id: true });

/** The path parameters, which the server parses its requests with. */
export const worldParams = z.object({ world });
export const entryParams = z.object({ id });
export const npcParams = z.object({ world, stem });
const folder = z
  .string()
  .meta({ description: "The folder under `images/`: one segment." });
export const commonUploadParams = z.object({ path: folder });
export const worldUploadParams = z.object({ world, path: folder });
/** Which of two entries with one id a GET, PUT or DELETE is about. */
export const scopeQuery = z.object({
  currentWorld: z.string().optional().meta({
    description:
      "The World that has the entry now, empty for Common; else the first scope that has the id.",
  }),
});
export const uploadQuery = z.object({
  name: z.string().optional().meta({
    description: "The original filename, a hint for the file's name.",
  }),
});

/** A Scenario as written: the editor's text. */
export const scenarioSchema = apiScenarioResponseSchema.shape.scenario;

/** The preconditions of a whole file: `noun` names it in the contract. */
const filePreconditions = (noun: string) =>
  z.object({
    "If-Match": z
      .string()
      .optional()
      .meta({ description: `To replace: the ${noun}'s current ETag.` }),
    "If-None-Match": z
      .literal("*")
      .optional()
      .meta({ description: `To create: there must be no ${noun} yet.` }),
  });

/** The PUT that both replaces and creates a whole file. */
const filePut = <Id extends string>({
  operationId,
  noun,
  summary,
  stored,
  requestParams,
  body,
  saved,
  also,
}: {
  operationId: Id;
  noun: string;
  summary: string;
  /** How the body ends up on disk, the start of the description. */
  stored: string;
  requestParams: { path?: z.ZodObject };
  body: z.ZodType;
  saved: z.ZodType;
  /** Error statuses beyond those of every whole-file PUT. */
  also: (keyof typeof WRITE_ERRORS)[];
}) => ({
  operationId,
  summary,
  description: `${stored} A PUT sends \`If-Match\` to replace the ${noun}, or \`If-None-Match: *\` to create it: 428 when it sends neither, 412 when the ${noun} changed, is gone, or already exists.`,
  requestParams: { ...requestParams, header: filePreconditions(noun) },
  requestBody: jsonBody(body),
  responses: {
    200: { ...json(`The ${noun}, as replaced`, saved), headers: etag },
    201: { ...json(`The ${noun}, as created`, saved), headers: etag },
    ...writeErrors(400, 415, 500, 503, ...also),
    403: json(ERRORS[403], apiWriteErrorResponseSchema),
    412: {
      ...json(
        `The ${noun} changed, is gone or already exists (\`preconditionFailed\`).`,
        apiWriteErrorResponseSchema,
      ),
      headers: etag,
    },
    428: json(
      "Neither `If-Match` nor `If-None-Match: *` (`preconditionRequired`).",
      apiWriteErrorResponseSchema,
    ),
  },
});

/** The GET of a whole file. */
const fileGet = <Id extends string>(
  operationId: Id,
  summary: string,
  requestParams: { path?: z.ZodObject },
  body: z.ZodType,
) => ({
  operationId,
  summary,
  requestParams,
  responses: {
    200: { ...json(summary, body), headers: etag },
    ...errors(400, 403, 404, 500, 503),
  },
});

const SCENARIO_STORED =
  "The Markdown is stored with LF line endings and one trailing newline.";
const TRACKS_STORED =
  "The whole list is replaced, in the order sent; `music.json` keeps its `$schema`.";

/** The GET and PUT of one scope's track list. */
const trackList = <Get extends string, Put extends string>(
  getId: Get,
  putId: Put,
  scope: string,
  requestParams: { path?: z.ZodObject },
  ...also: (keyof typeof WRITE_ERRORS)[]
) => ({
  get: fileGet(
    getId,
    `${scope}'s track list`,
    requestParams,
    apiTrackListResponseSchema,
  ),
  put: filePut({
    operationId: putId,
    noun: "track list",
    summary: `Replace or create ${scope}'s track list`,
    stored: TRACKS_STORED,
    requestParams,
    body: trackListSchema,
    saved: apiTrackListResponseSchema,
    also,
  }),
});

const validators = z.object({ ETag: z.string(), "Last-Modified": z.string() });
const imageContent = Object.fromEntries(
  [...new Set(Object.values(IMAGE_TYPES))].map((type) => [
    type,
    { schema: { type: "string" as const, format: "binary" } },
  ]),
);
const image: ZodOpenApiResponseObject = {
  description: "The image's bytes.",
  headers: validators,
  content: imageContent,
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

const UPLOAD_ERRORS = {
  400: "An unsafe World or folder name (`invalidPath`).",
  403: "The folder leads outside DATA_DIR (`forbidden`).",
  404: "No such World (`notFound`).",
  413: "Over 20 MB (`payloadTooLarge`).",
  415: "Not an image type (`unsupportedMediaType`), or bytes or a filename extension of another one (`imageTypeMismatch`).",
  500: ERRORS[500],
  503: ERRORS[503],
};

/** The raw bytes of a new image file (ADR 0004). */
const imagePost = <Id extends string>(operationId: Id, path: z.ZodObject) => ({
  operationId,
  summary: "Create an image file",
  requestParams: { path, query: uploadQuery },
  requestBody: { required: true, content: imageContent },
  responses: {
    201: {
      ...json("The new file's path under `images/`", apiImageResponseSchema),
      headers: z.object({ Location: z.string() }),
    },
    ...Object.fromEntries(
      Object.entries(UPLOAD_ERRORS).map(([status, description]) => [
        status,
        json(description, apiWriteErrorResponseSchema),
      ]),
    ),
  },
});

export const API_PATHS = {
  "/api/worlds": view("listWorlds", "Every World", apiWorldsResponseSchema),
  "/api/skills": {
    ...view("listSkills", "Every Skill", apiSkillsResponseSchema),
    post: entryPost(
      "createSkill",
      "Create a Custom Skill",
      newSkillSchema,
      apiSkillResponseSchema,
    ),
  },
  "/api/states": {
    post: entryPost(
      "createState",
      "Create a Custom state",
      newRuleSchema,
      apiStateResponseSchema,
    ),
  },
  "/api/qualities": {
    post: entryPost(
      "createQuality",
      "Create a Custom quality",
      newRuleSchema,
      apiQualityResponseSchema,
    ),
  },
  "/api/rules": view("listRules", "The Rules", apiRulesResponseSchema),
  "/api/talents": {
    ...view("listTalents", "Every talent", apiTalentsResponseSchema),
    post: entryPost(
      "createTalent",
      "Create a Custom talent",
      newTalentSchema,
      apiTalentResponseSchema,
    ),
  },
  "/api/npcs": view("listNpcs", "Every NPC", apiNpcsResponseSchema),
  "/api/music": view("listMusic", "Every track", apiMusicResponseSchema),
  "/api/illustrations": {
    ...view(
      "listIllustrations",
      "Every Illustration",
      apiIllustrationsResponseSchema,
    ),
    post: entryPost(
      "createIllustration",
      "Create an Illustration",
      newIllustrationSchema,
      apiIllustrationResponseSchema,
      404,
    ),
  },
  "/api/translations": view(
    "getTranslationReport",
    "The Translation coverage",
    translationReportSchema,
  ),
  "/api/talents/{id}": {
    ...entryGet(
      "getTalent",
      "A talent",
      { path: entryParams },
      apiTalentResponseSchema,
    ),
    ...entryWrites(
      "replaceTalent",
      "deleteTalent",
      "a Custom talent",
      talentSchema,
      apiTalentResponseSchema,
      "catalog",
    ),
  },
  "/api/skills/{id}": {
    ...entryGet(
      "getSkill",
      "A Skill",
      { path: entryParams },
      apiSkillResponseSchema,
    ),
    ...entryWrites(
      "replaceSkill",
      "deleteSkill",
      "a Custom Skill",
      skillEntrySchema,
      apiSkillResponseSchema,
      "catalog",
    ),
  },
  "/api/states/{id}": {
    ...entryGet(
      "getState",
      "A state",
      { path: entryParams },
      apiStateResponseSchema,
    ),
    ...entryWrites(
      "replaceState",
      "deleteState",
      "a Custom state",
      ruleEntrySchema,
      apiStateResponseSchema,
      "catalog",
    ),
  },
  "/api/qualities/{id}": {
    ...entryGet(
      "getQuality",
      "A quality",
      { path: entryParams },
      apiQualityResponseSchema,
    ),
    ...entryWrites(
      "replaceQuality",
      "deleteQuality",
      "a Custom quality",
      ruleEntrySchema,
      apiQualityResponseSchema,
      "catalog",
    ),
  },
  "/api/illustrations/{id}": {
    ...entryGet(
      "getIllustration",
      "An Illustration",
      { path: entryParams, query: scopeQuery },
      apiIllustrationResponseSchema,
    ),
    ...entryWrites(
      "replaceIllustration",
      "deleteIllustration",
      "an Illustration",
      illustrationSchema,
      apiIllustrationResponseSchema,
      "scoped",
    ),
  },
  "/api/worlds/{world}/npcs": {
    post: {
      ...entryPost(
        "createNpc",
        "Create an NPC",
        npcSchema,
        apiNpcResponseSchema,
        403,
        404,
      ),
      requestParams: { path: worldParams },
    },
  },
  "/api/worlds/{world}/npcs/{stem}": {
    ...entryGet("getNpc", "An NPC", { path: npcParams }, apiNpcResponseSchema),
    ...entryWrites(
      "replaceNpc",
      "deleteNpc",
      "an NPC",
      npcSchema,
      apiNpcResponseSchema,
      "npc",
    ),
  },
  "/api/worlds/{world}/scenario": {
    get: fileGet(
      "getScenario",
      "A World's Scenario",
      { path: worldParams },
      apiScenarioResponseSchema,
    ),
    put: filePut({
      operationId: "replaceScenario",
      noun: "Scenario",
      summary: "Replace or create a World's Scenario",
      stored: SCENARIO_STORED,
      requestParams: { path: worldParams },
      body: scenarioSchema,
      saved: apiScenarioResponseSchema,
      also: [404],
    }),
  },
  "/api/common/music": trackList(
    "getCommonMusic",
    "replaceCommonMusic",
    "Common",
    {},
    409,
  ),
  "/api/worlds/{world}/music": trackList(
    "getWorldMusic",
    "replaceWorldMusic",
    "a World",
    { path: worldParams },
    404,
    409,
  ),
  "/api/common/images/{path}": {
    ...imageGet("getCommonImage", {}),
    post: imagePost("createCommonImage", commonUploadParams),
  },
  "/api/worlds/{world}/images/{path}": {
    ...imageGet("getWorldImage", { world }),
    post: imagePost("createWorldImage", worldUploadParams),
  },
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
