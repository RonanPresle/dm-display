import type { Server } from "node:http";
import { resolve as resolvePath } from "node:path";
import { fileURLToPath } from "node:url";
import { createAppServer } from "./app.ts";

export const HOST = "127.0.0.1";
export const DEFAULT_PORT = 3001;

export function parsePort(raw: string | undefined): number {
  const trimmed = raw?.trim();
  if (!trimmed) return DEFAULT_PORT;
  if (!/^\d+$/.test(trimmed)) throw new Error(`Invalid PORT: ${raw}`);
  const port = Number(trimmed);
  if (port > 65535) throw new Error(`Invalid PORT: ${raw}`);
  return port;
}

export function startServer(options?: {
  dataDir?: string;
  port?: number;
}): Promise<Server> {
  const server = createAppServer(options?.dataDir);
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(options?.port ?? DEFAULT_PORT, HOST, () => {
      server.off("error", reject);
      resolve(server);
    });
  });
}

if (
  process.argv[1] &&
  resolvePath(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  void startServer({
    dataDir: process.env.DATA_DIR,
    port: parsePort(process.env.PORT),
  }).catch((err: unknown) => {
    console.error(err);
    process.exitCode = 1;
  });
}
