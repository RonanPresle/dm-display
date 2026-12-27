/** What the handlers of the operations share. */
import type { IncomingMessage, ServerResponse } from "node:http";
import type { Context } from "openapi-backend";
import type { z } from "zod";
import { decodeSafeSegment } from "../storage/paths.ts";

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
