import { createReadStream } from "node:fs";
import { readFile } from "node:fs/promises";
import { createServer, type Server, type ServerResponse } from "node:http";
import { extname } from "node:path";
import type { ApiError, ErrorCode } from "@dm-display/shared";
import { apiError } from "./errors.ts";
import { WORLDS, type ScanResult } from "./layout.ts";
import { scanMusicDataDir } from "./music-scanner.ts";
import { decodeSafeSegment, resolveSafeFile } from "./paths.ts";
import { scanRules } from "./rules-scanner.ts";
import { scanDataDir } from "./scanner.ts";
import { scanTalents } from "./talents-scanner.ts";
import { scanWorlds } from "./worlds-scanner.ts";

const SCENARIO_RE = /^\/api\/worlds\/([^/]*)\/scenario$/;
const ASSET_RE = /^\/api\/worlds\/([^/]*)\/assets\/([^/]*)$/;
export const IMAGE_TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
};

function send(
  res: ServerResponse,
  status: number,
  body: unknown,
  allow?: string,
) {
  const md = typeof body === "string";
  const ct = `${md ? "text/markdown" : "application/json"}; charset=utf-8`;
  const h: Record<string, string> = {
    "Content-Type": ct,
    "Cache-Control": "no-store",
  };
  if (allow) h.Allow = allow;
  res.writeHead(status, h).end(md ? body : JSON.stringify(body));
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
const fail = (
  res: ServerResponse,
  status: number,
  code: HttpCode,
  allow?: string,
) => send(res, status, { error: apiError(code, {}) }, allow);

type Scan = (dataDir: string | undefined) => Promise<ScanResult<unknown>>;
const SCANS = new Map<string, Scan>([
  ["/api/worlds", scanWorlds],
  ["/api/rules", scanRules],
  ["/api/talents", scanTalents],
  ["/api/data", scanDataDir],
  ["/api/music", scanMusicDataDir],
]);

async function serveAsset(
  res: ServerResponse,
  dataDir: string | undefined,
  rw: string,
  rf: string,
) {
  const file = decodeSafeSegment(rf);
  if (!decodeSafeSegment(rw) || !file) return fail(res, 400, "invalidPath");
  const mime = IMAGE_TYPES[extname(file).toLowerCase()];
  if (!mime) return fail(res, 415, "unsupportedMediaType");
  const r = await resolveSafeFile(dataDir, [WORLDS, rw, "assets", rf]);
  if (!r.ok) return sendError(res, r.status, r.error);
  const s = createReadStream(r.filePath);
  s.on("error", () =>
    res.headersSent ? res.destroy() : fail(res, 500, "internalError"),
  );
  s.on("open", () => {
    res.writeHead(200, {
      "Content-Type": mime,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    });
    s.pipe(res);
  });
  res.on("close", () => s.destroy());
}

export function createAppServer(dataDir: string | undefined): Server {
  return createServer((req, res) => {
    void (async () => {
      if (req.method !== "GET") {
        return fail(res, 405, "methodNotAllowed", "GET");
      }
      const path = (req.url ?? "/").split("?")[0] ?? "/";
      const scan = SCANS.get(path);
      if (scan) {
        const r = await scan(dataDir);
        return r.ok ? send(res, 200, r.data) : sendError(res, 503, r.error);
      }
      const m = SCENARIO_RE.exec(path);
      if (m) {
        const r = await resolveSafeFile(dataDir, [
          WORLDS,
          m[1] ?? "",
          "scenario.md",
        ]);
        if (!r.ok) return sendError(res, r.status, r.error);
        return send(res, 200, await readFile(r.filePath, "utf8"));
      }
      const a = ASSET_RE.exec(path);
      if (a) return serveAsset(res, dataDir, a[1] ?? "", a[2] ?? "");
      fail(res, 404, "notFound");
    })().catch(() => {
      if (!res.headersSent) fail(res, 500, "internalError");
    });
  });
}
