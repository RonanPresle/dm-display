import { createReadStream, readFileSync } from "node:fs";
import { stat } from "node:fs/promises";
import {
  createServer,
  type IncomingMessage,
  type Server,
  type ServerResponse,
} from "node:http";
import { extname } from "node:path";
import { fileURLToPath } from "node:url";
import { OpenAPIBackend, type Context, type Document } from "openapi-backend";
import { IMAGE_TYPES } from "@dm-display/shared";
import { worldParams, type OperationId } from "@dm-display/shared/openapi";
import { COMMON, WORLDS, openDataDir } from "../storage/layout.ts";
import { decodeSafeSegment, resolveFile } from "../storage/paths.ts";
import { openContent, type Content } from "../domain/content.ts";
import { LIST_VIEWS } from "../domain/list-views.ts";
import { getScenario } from "../domain/scenario.ts";
import { entryHandlers } from "./entry-handlers.ts";
import { imageHandlers } from "./image-handlers.ts";
import { npcHandlers } from "./npc-handlers.ts";
import { writeHandlers } from "./write-handlers.ts";
import {
  pathParams,
  rawParam,
  type Exchange,
  type Handler,
} from "./exchange.ts";
import { fail, send, sendError } from "./send.ts";

const isDocument = (value: unknown): value is Document =>
  typeof value === "object" &&
  value !== null &&
  "openapi" in value &&
  "paths" in value;

/** The committed contract (ADR 0006): its paths are the server's routes. */
function readDefinition(): Document {
  const url = new URL("../../../openapi.json", import.meta.url);
  const value: unknown = JSON.parse(readFileSync(fileURLToPath(url), "utf8"));
  if (!isDocument(value)) throw new Error("openapi.json is not OpenAPI");
  return value;
}

/** Whether the request's validators match: `If-None-Match` wins over `If-Modified-Since`. */
function isFresh(
  req: IncomingMessage,
  validators: { ETag: string; "Last-Modified": string },
): boolean {
  const none = req.headers["if-none-match"];
  if (none !== undefined)
    return none
      .split(",")
      .some(
        (t) =>
          t.trim() === "*" || t.trim().replace(/^W\//, "") === validators.ETag,
      );
  const since = Date.parse(req.headers["if-modified-since"] ?? "");
  return since >= Date.parse(validators["Last-Modified"]);
}

/**
 * Streams `<scope>/images/<rawPath…>`; every segment is checked. `scope` is
 * the folders above `images/`: `["common"]` or `["worlds", <raw World>]`.
 */
async function serveImage(
  req: IncomingMessage,
  res: ServerResponse,
  dataDir: string | undefined,
  scope: string[],
  rawPath: string,
) {
  const decoded = [...scope, ...rawPath.split("/")].map(decodeSafeSegment);
  const file = decoded.at(-1);
  if (!file || decoded.includes(null)) return fail(res, "invalidPath");
  const mime = IMAGE_TYPES[extname(file).toLowerCase()];
  if (!mime) return fail(res, "unsupportedMediaType");
  const open = await openDataDir(dataDir);
  if (!open.ok) return sendError(res, open.error, {});
  const segments = decoded.filter((segment) => segment !== null);
  const r = await resolveFile(
    open.data,
    segments.toSpliced(scope.length, 0, "images"),
  );
  if (!r.ok) return fail(res, r.code);
  const info = await stat(r.filePath).catch(() => null);
  if (!info) return fail(res, "notFound");
  const validators = {
    ETag: `"${info.size.toString(16)}-${Math.trunc(info.mtimeMs).toString(16)}"`,
    "Last-Modified": new Date(info.mtimeMs).toUTCString(),
  };
  if (isFresh(req, validators)) {
    res.writeHead(304, {
      ...validators,
      "Cache-Control": "no-cache",
      "X-Content-Type-Options": "nosniff",
    });
    return res.end();
  }
  const s = createReadStream(r.filePath);
  s.on("error", () =>
    res.headersSent ? res.destroy() : fail(res, "internalError"),
  );
  s.on("open", () => {
    res.writeHead(200, {
      "Content-Type": mime,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-cache",
      ...validators,
    });
    s.pipe(res);
  });
  res.on("close", () => s.destroy());
}

/** `GET /api/worlds/{world}/scenario`: the envelope, or the file's error. */
const serveScenario: Handler = async (context, x) => {
  const params = pathParams(worldParams, context, x);
  if (!params) return fail(x.res, "invalidPath");
  const open = await openDataDir(x.dataDir);
  if (!open.ok) return sendError(x.res, open.error, {});
  const got = await getScenario(open.data, params.world);
  if (!got.ok) return fail(x.res, got.code);
  send(x.res, 200, got.body);
};

/** A list view of the whole DATA_DIR. */
const view =
  (list: (content: Content) => Promise<unknown>): Handler =>
  async (_, { res, dataDir }) => {
    const open = await openDataDir(dataDir);
    if (!open.ok) return sendError(res, open.error, {});
    send(res, 200, await list(openContent(open.data)));
  };

export const handlers: Record<OperationId, Handler> = {
  ...entryHandlers,
  ...writeHandlers,
  ...imageHandlers,
  ...npcHandlers,
  listWorlds: view(LIST_VIEWS.worlds),
  listSkills: view(LIST_VIEWS.skills),
  listRules: view(LIST_VIEWS.rules),
  listTalents: view(LIST_VIEWS.talents),
  listNpcs: view(LIST_VIEWS.npcs),
  listMusic: view(LIST_VIEWS.music),
  listIllustrations: view(LIST_VIEWS.illustrations),
  getTranslationReport: view(LIST_VIEWS.translations),
  getScenario: serveScenario,
  getCommonImage: (context, x) =>
    serveImage(x.req, x.res, x.dataDir, [COMMON], rawParam(context, x, "path")),
  getWorldImage: (context, x) =>
    serveImage(
      x.req,
      x.res,
      x.dataDir,
      [WORLDS, rawParam(context, x, "world")],
      rawParam(context, x, "path"),
    ),
};

/**
 * The path openapi-backend matches, which only has to have the request's shape:
 * handlers read their parameters from the raw path. The router takes one
 * non-empty segment per parameter and percent-decodes it, so an image's path is
 * folded into one, an empty World is filled in, and no escape is left to make
 * it throw. The handler then refuses what is unsafe.
 */
const routingPath = (path: string) =>
  path
    .replace(/^(\/api\/(?:common|worlds\/[^/]*)\/images\/).*$/s, "$1_")
    .replace(/^\/api\/worlds\/\//, "/api/worlds/_/")
    .replaceAll("%", "_");

/** The methods the contract declares on `path`, as an `Allow` header. */
const allowedMethods = (path: string) =>
  [...new Set(api.getOperations().map((operation) => operation.method))]
    .filter((method) => api.matchOperation({ method, path, headers: {} }))
    .map((method) => method.toUpperCase())
    .join(", ");

const api = new OpenAPIBackend({
  definition: readDefinition(),
  // Skips its document check, which only knows OpenAPI 3.0: ours is 3.1.
  quick: true,
  strict: true,
  // Handlers parse their input with zod (ADR 0006).
  validate: false,
  ignoreTrailingSlashes: false,
  handlers: {
    ...handlers,
    notFound: (_: Context, { res }: Exchange) => fail(res, "notFound"),
    methodNotAllowed: (context: Context, { res }: Exchange) => {
      res.setHeader("Allow", allowedMethods(context.request.path));
      fail(res, "methodNotAllowed");
    },
  },
});
let initialised: Promise<unknown> | undefined;

export function createAppServer(dataDir: string | undefined): Server {
  return createServer((req, res) => {
    void (async () => {
      const path = (req.url ?? "/").split("?")[0] ?? "/";
      await (initialised ??= api.init());
      await api.handleRequest(
        { method: req.method ?? "GET", path: routingPath(path), headers: {} },
        { req, res, dataDir, path } satisfies Exchange,
      );
    })().catch(() => {
      if (!res.headersSent) fail(res, "internalError");
    });
  });
}
