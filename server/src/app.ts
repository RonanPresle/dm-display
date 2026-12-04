import { createReadStream } from "node:fs";
import { readFile } from "node:fs/promises";
import { createServer, type Server, type ServerResponse } from "node:http";
import { extname } from "node:path";
import { scanMusicDataDir } from "./music-scanner.ts";
import { decodeSafeSegment, resolveSafeFile } from "./paths.ts";
import { scanDataDir } from "./scanner.ts";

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

export function createAppServer(dataDir: string | undefined): Server {
  return createServer((req, res) => {
    void (async () => {
      if (req.method !== "GET") {
        return send(res, 405, { error: "Method not allowed" }, "GET");
      }
      const path = (req.url ?? "/").split("?")[0] ?? "/";
      if (path === "/api/data") {
        const r = await scanDataDir(dataDir);
        return send(res, r.ok ? 200 : 503, r.ok ? r.data : { error: r.error });
      }
      if (path === "/api/music") {
        const r = await scanMusicDataDir(dataDir);
        return send(res, r.ok ? 200 : 503, r.ok ? r.data : { error: r.error });
      }
      const m = SCENARIO_RE.exec(path);
      if (m) {
        const r = await resolveSafeFile(dataDir, [m[1] ?? "", "scenario.md"]);
        if (!r.ok) return send(res, r.status, { error: r.error });
        return send(res, 200, await readFile(r.filePath, "utf8"));
      }
      const a = ASSET_RE.exec(path);
      if (a) {
        const [, rw = "", rf = ""] = a;
        const file = decodeSafeSegment(rf);
        if (!decodeSafeSegment(rw) || !file)
          return send(res, 400, { error: "Invalid path" });
        const mime = IMAGE_TYPES[extname(file).toLowerCase()];
        if (!mime) return send(res, 415, { error: "Unsupported media type" });
        const r = await resolveSafeFile(dataDir, [rw, "assets", rf]);
        if (!r.ok) return send(res, r.status, { error: r.error });
        const s = createReadStream(r.filePath);
        s.on("error", () =>
          res.headersSent
            ? res.destroy()
            : send(res, 500, { error: "Internal server error" }),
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
        return;
      }
      send(res, 404, { error: "Not found" });
    })().catch(() => {
      if (!res.headersSent) send(res, 500, { error: "Internal server error" });
    });
  });
}
