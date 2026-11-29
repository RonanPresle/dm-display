import { readFile } from "node:fs/promises";
import {
  createServer,
  type IncomingMessage,
  type Server,
  type ServerResponse,
} from "node:http";
import { resolveSafeFile } from "./paths.ts";
import { scanDataDir } from "./scanner.ts";

function sendJson(
  res: ServerResponse,
  status: number,
  body: unknown,
  headers: Record<string, string> = {},
): void {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...headers,
  });
  res.end(JSON.stringify(body));
}

async function handleRequest(
  req: IncomingMessage,
  res: ServerResponse,
  dataDir: string | undefined,
): Promise<void> {
  if (req.method !== "GET") {
    sendJson(res, 405, { error: "Method not allowed" }, { Allow: "GET" });
    return;
  }
  const pathname = (req.url ?? "/").split("?")[0] ?? "/";
  if (pathname === "/api/data") {
    const result = await scanDataDir(dataDir);
    sendJson(
      res,
      result.ok ? 200 : 503,
      result.ok ? result.data : { error: result.error },
    );
    return;
  }
  const parts = pathname.split("/");
  if (
    parts.length === 5 &&
    parts[1] === "api" &&
    parts[2] === "worlds" &&
    parts[4] === "scenario"
  ) {
    const resolved = await resolveSafeFile(dataDir, [
      parts[3] ?? "",
      "scenario.md",
    ]);
    if (!resolved.ok) {
      sendJson(res, resolved.status, { error: resolved.error });
      return;
    }
    const content = await readFile(resolved.filePath, "utf8");
    res.writeHead(200, {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "no-store",
    });
    res.end(content);
    return;
  }
  sendJson(res, 404, { error: "Not found" });
}

export function createAppServer(dataDir: string | undefined): Server {
  return createServer((req, res) => {
    void handleRequest(req, res, dataDir).catch(() => {
      if (!res.headersSent) {
        sendJson(res, 500, { error: "Internal server error" });
      }
    });
  });
}
