import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import {
  createServer,
  type IncomingMessage,
  type Server,
  type ServerResponse,
} from "node:http";
import { extname } from "node:path";
import type { ApiError, ErrorCode } from "@dm-display/shared";
import { apiError } from "./errors.ts";
import { COMMON, WORLDS, openDataDir, type ScanResult } from "./layout.ts";
import { scanIllustrations } from "./illustrations-scanner.ts";
import { scanMusicDataDir } from "./music-scanner.ts";
import { decodeSafeSegment, resolveSafeFile } from "./paths.ts";
import { readScenario } from "./scenario-scanner.ts";
import { openContent, type Content } from "./content.ts";
import { scanNpcs } from "./scanner.ts";
import { scanTranslationReport } from "./translations-scanner.ts";
import { rulesView, skillsView, talentsView } from "./views.ts";
import { scanWorlds } from "./worlds-scanner.ts";

const SCENARIO_RE = /^\/api\/worlds\/([^/]*)\/scenario$/;
const COMMON_IMAGE_RE = /^\/api\/common\/images\/(.*)$/;
const IMAGE_RE = /^\/api\/worlds\/([^/]*)\/images\/(.*)$/;
export const IMAGE_TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
};

function send(res: ServerResponse, status: number, body: unknown) {
  res
    .writeHead(status, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    })
    .end(JSON.stringify(body));
}

/** Every error body is `{ error: { code, params } }` (ADR 0003). */
const sendError = (res: ServerResponse, status: number, error: ApiError) =>
  send(res, status, { error });

type HttpCode = Extract<
  ErrorCode,
  | "invalidPath"
  | "unsupportedMediaType"
  | "methodNotAllowed"
  | "notFound"
  | "internalError"
>;
const fail = (res: ServerResponse, status: number, code: HttpCode) =>
  sendError(res, status, apiError(code, {}));

type Scan = (dataDir: string | undefined) => Promise<ScanResult<unknown>>;
const SCANS = new Map<string, Scan>([
  ["/api/worlds", scanWorlds],
  ["/api/npcs", scanNpcs],
  ["/api/translations", scanTranslationReport],
  ["/api/music", scanMusicDataDir],
  ["/api/illustrations", scanIllustrations],
]);

/** An endpoint read from the request's {@link Content}. */
type View = (content: Content) => Promise<unknown>;
const VIEWS = new Map<string, View>([
  ["/api/rules", rulesView],
  ["/api/talents", talentsView],
  ["/api/skills", skillsView],
]);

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
  if (!file || decoded.includes(null)) return fail(res, 400, "invalidPath");
  const mime = IMAGE_TYPES[extname(file).toLowerCase()];
  if (!mime) return fail(res, 415, "unsupportedMediaType");
  const r = await resolveSafeFile(dataDir, [
    ...scope,
    "images",
    ...rawPath.split("/"),
  ]);
  if (!r.ok) return sendError(res, r.status, r.error);
  const info = await stat(r.filePath).catch(() => null);
  if (!info) return fail(res, 404, "notFound");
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
    res.headersSent ? res.destroy() : fail(res, 500, "internalError"),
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

/** `GET /api/worlds/<raw World>/scenario`: the envelope, or the file's error. */
async function serveScenario(
  res: ServerResponse,
  dataDir: string | undefined,
  rawWorld: string,
) {
  const r = await resolveSafeFile(dataDir, [WORLDS, rawWorld, "scenario.md"]);
  if (!r.ok) return sendError(res, r.status, r.error);
  const open = await openDataDir(dataDir);
  if (!open.ok) return sendError(res, 503, open.error);
  const world = decodeSafeSegment(rawWorld) ?? "";
  send(res, 200, await readScenario(open.data, r.filePath, world));
}

export function createAppServer(dataDir: string | undefined): Server {
  return createServer((req, res) => {
    void (async () => {
      if (req.method !== "GET") {
        res.setHeader("Allow", "GET");
        return fail(res, 405, "methodNotAllowed");
      }
      const path = (req.url ?? "/").split("?")[0] ?? "/";
      const view = VIEWS.get(path);
      if (view) {
        const open = await openDataDir(dataDir);
        if (!open.ok) return sendError(res, 503, open.error);
        return send(res, 200, await view(openContent(open.data)));
      }
      const scan = SCANS.get(path);
      if (scan) {
        const r = await scan(dataDir);
        return r.ok ? send(res, 200, r.data) : sendError(res, 503, r.error);
      }
      const m = SCENARIO_RE.exec(path);
      if (m) return serveScenario(res, dataDir, m[1] ?? "");
      const img = IMAGE_RE.exec(path);
      if (img)
        return serveImage(
          req,
          res,
          dataDir,
          [WORLDS, img[1] ?? ""],
          img[2] ?? "",
        );
      const common = COMMON_IMAGE_RE.exec(path);
      if (common)
        return serveImage(req, res, dataDir, [COMMON], common[1] ?? "");
      fail(res, 404, "notFound");
    })().catch(() => {
      if (!res.headersSent) fail(res, 500, "internalError");
    });
  });
}
