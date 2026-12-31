/** POST, PUT and DELETE of the entries of the one catalog resource. */
import type { IncomingMessage } from "node:http";
import { text } from "node:stream/consumers";
import type { z } from "zod";
import {
  packFreeText,
  ruleEntrySchema,
  skillEntrySchema,
  talentSchema,
  type ValidationWarning,
} from "@dm-display/shared";
import {
  entryParams,
  illustrationSchema,
  newIllustrationSchema,
  newRuleSchema,
  newSkillSchema,
  newTalentSchema,
} from "@dm-display/shared/openapi";
import {
  ILLUSTRATIONS,
  QUALITIES,
  SKILLS,
  STATES,
  TALENTS,
  type CatalogResource,
} from "../domain/catalog-resource.ts";
import {
  createEntry,
  createIllustration,
  deleteEntry,
  replaceEntryOf,
} from "../domain/catalog-writes.ts";
import type { Saved, WriteFailure } from "../domain/result.ts";
import { apiError } from "../storage/errors.ts";
import { InvalidJsonError, parseJson } from "../storage/json-file.ts";
import { openDataDir } from "../storage/layout.ts";
import { fileWarning, schemaWarnings } from "../storage/warnings.ts";
import { pathParams, type Exchange, type Handler } from "./exchange.ts";
import { fail, send, sendError, sendInvalid } from "./send.ts";

const isJson = (req: IncomingMessage) =>
  req.headers["content-type"]?.split(";")[0]?.trim().toLowerCase() ===
  "application/json";

const pointer = (path: readonly PropertyKey[]) =>
  path
    .map((key) => `/${String(key).replaceAll("~", "~0").replaceAll("/", "~1")}`)
    .join("");

/** The body with its Free text `fields` as they are stored. */
function packed(body: unknown, fields: readonly string[]): unknown {
  if (typeof body !== "object" || body === null || Array.isArray(body))
    return body;
  const entries = Object.entries(body).map(([key, value]) => [
    key,
    fields.includes(key) ? packFreeText(value) : value,
  ]);
  return Object.fromEntries(entries.filter(([, value]) => value !== undefined));
}

type Parsed<T> =
  { ok: true; value: T } | { ok: false; issues: ValidationWarning[] };

/** The request's JSON body, checked; an issue's `path` is a JSON Pointer. */
async function readBody<T>(
  req: IncomingMessage,
  schema: z.ZodType<T>,
  freeText: readonly string[],
): Promise<Parsed<T>> {
  let raw: unknown;
  try {
    raw = parseJson(await text(req));
  } catch (err) {
    if (!(err instanceof InvalidJsonError)) throw err;
    return { ok: false, issues: [fileWarning("", err)] };
  }
  const parsed = schema.safeParse(packed(raw, freeText));
  if (parsed.success) return { ok: true, value: parsed.data };
  const issues = parsed.error.issues.flatMap((issue) =>
    schemaWarnings(pointer(issue.path), { issues: [issue] }, []),
  );
  return { ok: false, issues };
}

/** The ETag named by `If-Match`, without its quotes. */
const ifMatch = (req: IncomingMessage) =>
  req.headers["if-match"]?.replace(/^"(.*)"$/, "$1");

/** DATA_DIR, or `undefined` once the request is answered for lack of it. */
async function dataDirOf({ res, dataDir }: Exchange) {
  const open = await openDataDir(dataDir);
  if (open.ok) return open.data;
  sendError(res, open.error, {});
  return undefined;
}

function refuse({ res }: Exchange, failure: WriteFailure) {
  const headers: Record<string, string> = {};
  if (failure.code === "preconditionFailed" && failure.etag !== null)
    headers["ETag"] = `"${failure.etag}"`;
  sendError(res, apiError(failure.code, {}), headers);
}

/** `{ <key>: entity, warnings }` under the new ETag. */
function sendSaved(
  { res }: Exchange,
  status: number,
  key: string,
  saved: Saved<unknown>,
  headers: Record<string, string>,
) {
  const body = { [key]: saved.entity, warnings: saved.warnings };
  send(res, status, body, { ...headers, ETag: `"${saved.etag}"` });
}

type Writes<Item extends { id: string }, E extends { id: string }> = {
  /** The entity's key in the body, and its collection's URL. */
  key: string;
  url: string;
  resource: CatalogResource<Item, E>;
  schema: z.ZodType<E>;
  newSchema: z.ZodType<Omit<E, "id">>;
  /** When a new entry can be refused; `createEntry` cannot. */
  add?: (
    dataDir: string,
    value: Omit<E, "id">,
  ) => Promise<Saved<E> | WriteFailure>;
};

function catalogWrites<Item extends { id: string }, E extends { id: string }>({
  key,
  url,
  resource,
  schema,
  newSchema,
  add = (dataDir, value) => createEntry(resource, dataDir, value),
}: Writes<Item, E>): Record<"create" | "replace" | "remove", Handler> {
  return {
    create: async (_, x) => {
      const dataDir = await dataDirOf(x);
      if (dataDir === undefined) return;
      if (!isJson(x.req)) return fail(x.res, "unsupportedMediaType");
      const body = await readBody(x.req, newSchema, resource.freeText);
      if (!body.ok) return sendInvalid(x.res, body.issues);
      const made = await add(dataDir, body.value);
      if (!made.ok) return refuse(x, made);
      const location = `${url}/${made.entity.id}`;
      sendSaved(x, 201, key, made, { Location: location });
    },
    replace: async (context, x) => {
      const params = pathParams(entryParams, context, x);
      if (!params) return fail(x.res, "invalidPath");
      const dataDir = await dataDirOf(x);
      if (dataDir === undefined) return;
      if (!isJson(x.req)) return fail(x.res, "unsupportedMediaType");
      const expected = ifMatch(x.req);
      if (expected === undefined) return fail(x.res, "preconditionRequired");
      const body = await readBody(x.req, schema, resource.freeText);
      if (!body.ok) return sendInvalid(x.res, body.issues);
      if (body.value.id !== params.id)
        return sendInvalid(x.res, [
          { path: "/id", code: "invalidValue", params: { field: "id" } },
        ]);
      const saved = await replaceEntryOf(
        resource,
        dataDir,
        body.value,
        expected,
      );
      if (!saved.ok) return refuse(x, saved);
      sendSaved(x, 200, key, saved, {});
    },
    remove: async (context, x) => {
      const params = pathParams(entryParams, context, x);
      if (!params) return fail(x.res, "invalidPath");
      const dataDir = await dataDirOf(x);
      if (dataDir === undefined) return;
      const expected = ifMatch(x.req);
      if (expected === undefined) return fail(x.res, "preconditionRequired");
      const gone = await deleteEntry(resource, dataDir, params.id, expected);
      if (!gone.ok) return refuse(x, gone);
      x.res.writeHead(204, { "Cache-Control": "no-store" }).end();
    },
  };
}

const talents = catalogWrites({
  key: "talent",
  url: "/api/talents",
  resource: TALENTS,
  schema: talentSchema,
  newSchema: newTalentSchema,
});

const skills = catalogWrites({
  key: "skill",
  url: "/api/skills",
  resource: SKILLS,
  schema: skillEntrySchema,
  newSchema: newSkillSchema,
});

const states = catalogWrites({
  key: "state",
  url: "/api/states",
  resource: STATES,
  schema: ruleEntrySchema,
  newSchema: newRuleSchema,
});

const qualities = catalogWrites({
  key: "quality",
  url: "/api/qualities",
  resource: QUALITIES,
  schema: ruleEntrySchema,
  newSchema: newRuleSchema,
});

const illustrations = catalogWrites({
  key: "illustration",
  url: "/api/illustrations",
  resource: ILLUSTRATIONS,
  schema: illustrationSchema,
  newSchema: newIllustrationSchema,
  add: createIllustration,
});

export const writeHandlers = {
  createIllustration: illustrations.create,
  replaceIllustration: illustrations.replace,
  deleteIllustration: illustrations.remove,
  createTalent: talents.create,
  replaceTalent: talents.replace,
  deleteTalent: talents.remove,
  createSkill: skills.create,
  replaceSkill: skills.replace,
  deleteSkill: skills.remove,
  createState: states.create,
  replaceState: states.replace,
  deleteState: states.remove,
  createQuality: qualities.create,
  replaceQuality: qualities.replace,
  deleteQuality: qualities.remove,
};
