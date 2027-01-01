/** What the handlers of the operations share. */
import type { IncomingMessage, ServerResponse } from "node:http";
import { scopeQuery } from "@dm-display/shared/openapi";
import type { Context } from "openapi-backend";
import type { z } from "zod";
import { openDataDir } from "../storage/layout.ts";
import { decodeSafeSegment } from "../storage/paths.ts";
import type { EntryResult } from "../domain/result.ts";
import { fail, send, sendError } from "./send.ts";

/** What a handler answers on; `path` is the raw request path, query aside. */
export interface Exchange {
  req: IncomingMessage;
  res: ServerResponse;
  dataDir: string | undefined;
  path: string;
}
export type Handler = (context: Context, exchange: Exchange) => unknown;

/**
 * The still-encoded value of one of the operation's path parameters. The last
 * one takes the rest of the path, as an image's `{path}` holds `/`.
 */
export function rawParam(
  context: Context,
  { path }: Exchange,
  name: string,
): string {
  const template = context.operation.path.split("/");
  const at = template.indexOf(`{${name}}`);
  const parts = path.split("/");
  return at === template.length - 1
    ? parts.slice(at).join("/")
    : (parts[at] ?? "");
}

/**
 * The operation's path parameters, decoded and parsed with the schema the
 * contract names; `null` when one of them is unsafe.
 */
function pathParams<T>(
  schema: z.ZodType<T> & { shape: object },
  context: Context,
  exchange: Exchange,
): T | null {
  const decoded = Object.keys(schema.shape).map((name) => [
    name,
    decodeSafeSegment(rawParam(context, exchange, name)),
  ]);
  const parsed = schema.safeParse(Object.fromEntries(decoded));
  return parsed.success ? parsed.data : null;
}

/**
 * The query, parsed with the schema the contract names, whose fields are all
 * optional strings: any query passes, unknown keys dropped.
 */
export const queryParams = <T>(schema: z.ZodType<T>, { req }: Exchange): T =>
  schema.parse(
    Object.fromEntries(
      new URL(req.url ?? "/", "http://localhost").searchParams,
    ),
  );

/** Which scope's entry a request names; `undefined` for any. */
export type ScopeOfRequest = (x: Exchange) => string | null | undefined;
export const anyScope: ScopeOfRequest = () => undefined;
export const namedScope: ScopeOfRequest = (x) => {
  const world = queryParams(scopeQuery, x).currentWorld;
  return world === "" ? null : world;
};

/** DATA_DIR, or `undefined` once the request is answered for lack of it. */
async function dataDirOf({ res, dataDir }: Exchange) {
  const open = await openDataDir(dataDir);
  if (open.ok) return open.data;
  sendError(res, open.error, {});
  return undefined;
}

/** A request's path parameters; `undefined` when one of them is unsafe. */
export type ParamsOf<P> = (context: Context, x: Exchange) => P | undefined;

/** The path parameters `schema` names. */
export const paramsOf =
  <T>(schema: Parameters<typeof pathParams<T>>[0]): ParamsOf<T> =>
  (context, x) =>
    pathParams(schema, context, x) ?? undefined;

/** An operation without path parameters. */
export const noParams: ParamsOf<null> = () => null;

/** Runs `handle` once the path and DATA_DIR are good, else answers why not. */
export const onDataDir =
  <P>(
    params: ParamsOf<P>,
    handle: (dataDir: string, params: P, x: Exchange) => unknown,
  ): Handler =>
  async (context, x) => {
    const given = params(context, x);
    if (given === undefined) return fail(x.res, "invalidPath");
    const dataDir = await dataDirOf(x);
    if (dataDir !== undefined) return handle(dataDir, given, x);
  };

/** A GET of one entity: `{ <key>, warnings }` under its ETag, if it has one. */
export const getHandler = <P>(
  key: string,
  params: ParamsOf<P>,
  read: (
    dataDir: string,
    params: P,
    x: Exchange,
  ) => Promise<EntryResult<unknown>>,
): Handler =>
  onDataDir(params, async (dataDir, given, x) => {
    const got = await read(dataDir, given, x);
    if (!got.ok) return fail(x.res, got.code);
    const headers: Record<string, string> = {};
    if (got.etag !== undefined) headers["ETag"] = `"${got.etag}"`;
    const body = { [key]: got.entity, warnings: got.warnings };
    send(x.res, 200, body, headers);
  });
