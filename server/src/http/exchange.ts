/** What the handlers of the operations share. */
import type { IncomingMessage, ServerResponse } from "node:http";
import type { Context } from "openapi-backend";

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
