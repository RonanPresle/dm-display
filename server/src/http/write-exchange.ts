/** What the handlers of the writes share. */
import type { IncomingMessage } from "node:http";
import { text } from "node:stream/consumers";
import type { z } from "zod";
import { packFreeText, type ValidationWarning } from "@dm-display/shared";
import type { Saved, WriteFailure } from "../domain/result.ts";
import { apiError } from "../storage/errors.ts";
import { InvalidJsonError, parseJson } from "../storage/json-file.ts";
import { fileWarning, schemaWarnings } from "../storage/warnings.ts";
import type { Exchange } from "./exchange.ts";
import { send, sendError } from "./send.ts";

export const isJson = (req: IncomingMessage) =>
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
export async function readBody<T>(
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
export const ifMatch = (req: IncomingMessage) =>
  req.headers["if-match"]?.replace(/^"(.*)"$/, "$1");

/**
 * The ETag a PUT of a whole file replaces, `null` to create; `undefined` when
 * neither `If-Match` nor `If-None-Match: *` is sent.
 */
export const fileExpected = (req: IncomingMessage) =>
  ifMatch(req) ?? (req.headers["if-none-match"] === "*" ? null : undefined);

export function refuse({ res }: Exchange, failure: WriteFailure) {
  const headers: Record<string, string> = {};
  if (failure.code === "preconditionFailed" && failure.etag !== null)
    headers["ETag"] = `"${failure.etag}"`;
  sendError(res, apiError(failure.code, {}), headers);
}

/** `{ <key>: entity, warnings }` under the new ETag. */
export function sendSaved(
  { res }: Exchange,
  status: number,
  key: string,
  saved: Saved<unknown>,
  headers: Record<string, string>,
) {
  const body = { [key]: saved.entity, warnings: saved.warnings };
  send(res, status, body, { ...headers, ETag: `"${saved.etag}"` });
}
