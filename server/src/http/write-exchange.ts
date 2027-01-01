/** The writes' request pipeline: a handler gives its schema and domain call. */
import type { IncomingMessage } from "node:http";
import { text } from "node:stream/consumers";
import type { z } from "zod";
import { packFreeText, type ValidationWarning } from "@dm-display/shared";
import type { Saved, WriteFailure } from "../domain/result.ts";
import { apiError } from "../storage/errors.ts";
import { InvalidJsonError, parseJson } from "../storage/json-file.ts";
import { fileWarning, schemaWarnings } from "../storage/warnings.ts";
import {
  onDataDir,
  type Exchange,
  type Handler,
  type ParamsOf,
} from "./exchange.ts";
import { fail, send, sendError, sendInvalid } from "./send.ts";

const isJson = (req: IncomingMessage) =>
  req.headers["content-type"]?.split(";")[0]?.trim().toLowerCase() ===
  "application/json";

const pointer = (path: readonly PropertyKey[]) =>
  path
    .map((key) => `/${String(key).replaceAll("~", "~0").replaceAll("/", "~1")}`)
    .join("");

/** `value` with the Free text at `path` packed; `*` is every item of a list. */
function packedAt(value: unknown, path: readonly string[]): unknown {
  const [key, ...rest] = path;
  if (key === undefined) return packFreeText(value);
  if (key === "*")
    return Array.isArray(value)
      ? value.map((item) => packedAt(item, rest))
      : value;
  if (typeof value !== "object" || value === null || Array.isArray(value))
    return value;
  const entries = Object.entries(value).map(([name, child]) => [
    name,
    name === key ? packedAt(child, rest) : child,
  ]);
  return Object.fromEntries(entries.filter(([, child]) => child !== undefined));
}

/** The body with its Free text `fields` (dotted paths) as they are stored. */
const packed = (body: unknown, fields: readonly string[]) =>
  fields.reduce((value, field) => packedAt(value, field.split(".")), body);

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

/**
 * The ETag a PUT of a whole file replaces, `null` to create; `undefined` when
 * neither `If-Match` nor `If-None-Match: *` is sent.
 */
const fileExpected = (req: IncomingMessage) =>
  ifMatch(req) ?? (req.headers["if-none-match"] === "*" ? null : undefined);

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

/** What a write's body must be, and where its Free text is. */
type Body<T> = { schema: z.ZodType<T>; freeText: readonly string[] };

/** The entity's key in the answer. */
type Keyed = { key: string };

/** A POST: 201 and the new entry's `Location`. */
export const createHandler = <P, T, S extends Saved<unknown>>({
  params,
  schema,
  freeText,
  key,
  create,
  location,
}: Body<T> &
  Keyed & {
    params: ParamsOf<P>;
    create: (dataDir: string, params: P, value: T) => Promise<S | WriteFailure>;
    location: (made: S, params: P) => string;
  }): Handler =>
  onDataDir(params, async (dataDir, given, x) => {
    if (!isJson(x.req)) return fail(x.res, "unsupportedMediaType");
    const body = await readBody(x.req, schema, freeText);
    if (!body.ok) return sendInvalid(x.res, body.issues);
    const made = await create(dataDir, given, body.value);
    if (!made.ok) return refuse(x, made);
    sendSaved(x, 201, key, made, { Location: location(made, given) });
  });

/** What a PUT sends to the domain, once its version is known. */
type Replace<P, T, Expected> = Body<T> &
  Keyed & {
    params: ParamsOf<P>;
    save: (
      dataDir: string,
      params: P,
      value: T,
      expected: Expected,
      x: Exchange,
    ) => Promise<Saved<unknown> | WriteFailure>;
  };

const putHandler = <P, T, Expected extends string | null>(
  expectedOf: (req: IncomingMessage) => Expected | undefined,
  {
    params,
    schema,
    freeText,
    key,
    save,
    check,
  }: Replace<P, T, Expected> & {
    check: (params: P, value: T) => ValidationWarning[];
  },
): Handler =>
  onDataDir(params, async (dataDir, given, x) => {
    if (!isJson(x.req)) return fail(x.res, "unsupportedMediaType");
    const expected = expectedOf(x.req);
    if (expected === undefined) return fail(x.res, "preconditionRequired");
    const body = await readBody(x.req, schema, freeText);
    if (!body.ok) return sendInvalid(x.res, body.issues);
    const issues = check(given, body.value);
    if (issues.length > 0) return sendInvalid(x.res, issues);
    const saved = await save(dataDir, given, body.value, expected, x);
    if (!saved.ok) return refuse(x, saved);
    sendSaved(x, expected === null ? 201 : 200, key, saved, {});
  });

/** A PUT over an entry, which `If-Match` names the version of. */
export const replaceHandler = <P, T>(
  given: Replace<P, T, string> & {
    /** What the body gets wrong about the path. */
    check: (params: P, value: T) => ValidationWarning[];
  },
): Handler => putHandler(ifMatch, given);

/** A PUT that replaces a whole file, or creates it (`expected` is `null`). */
export const fileHandler = <P, T>(
  given: Replace<P, T, string | null>,
): Handler => putHandler(fileExpected, { ...given, check: () => [] });

/** A DELETE of the version `If-Match` names: 204. */
export const deleteHandler = <P>(
  params: ParamsOf<P>,
  remove: (
    dataDir: string,
    params: P,
    expected: string,
    x: Exchange,
  ) => Promise<{ ok: true } | WriteFailure>,
): Handler =>
  onDataDir(params, async (dataDir, given, x) => {
    const expected = ifMatch(x.req);
    if (expected === undefined) return fail(x.res, "preconditionRequired");
    const gone = await remove(dataDir, given, expected, x);
    if (!gone.ok) return refuse(x, gone);
    x.res.writeHead(204, { "Cache-Control": "no-store" }).end();
  });
