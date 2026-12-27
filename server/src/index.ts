import type { Server } from "node:http";
import { dirname, resolve as resolvePath } from "node:path";
import { fileURLToPath } from "node:url";
import { createAppServer } from "./http/app.ts";
import { errCode } from "./storage/errors.ts";

export const HOST = "127.0.0.1";
export const DEFAULT_PORT = 3001;

export function loadEnvFileIfExists(envPath: string): void {
  try {
    process.loadEnvFile(envPath);
  } catch (err) {
    if (errCode(err) === "ENOENT") return;
    throw err;
  }
}

export function parsePort(raw: string | undefined): number {
  const s = raw?.trim();
  if (!s) return DEFAULT_PORT;
  const n = /^\d+$/.test(s) ? Number(s) : -1;
  if (n < 0 || n > 65535) throw new Error(`Invalid PORT: ${raw}`);
  return n;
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
  loadEnvFileIfExists(
    resolvePath(dirname(fileURLToPath(import.meta.url)), "../../.env"),
  );
  void startServer({
    dataDir: process.env.DATA_DIR,
    port: parsePort(process.env.PORT),
  }).catch((err: unknown) => {
    console.error(err);
    process.exitCode = 1;
  });
}
