/** What the handlers of the operations share. */
import type { IncomingMessage, ServerResponse } from "node:http";
import { scopeQuery } from "@dm-display/shared/openapi";
import type { Context } from "openapi-backend";
import type { z } from "zod";
import { openDataDir } from "../storage/layout.ts";
import { decodeSafeSegment } from "../storage/paths.ts";
import { sendError } from "./send.ts";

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
export function pathParams<T>(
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
export async function dataDirOf({ res, dataDir }: Exchange) {
  const open = await openDataDir(dataDir);
  if (open.ok) return open.data;
  sendError(res, open.error, {});
  return undefined;
}
