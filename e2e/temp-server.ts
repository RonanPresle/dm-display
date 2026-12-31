import { spawn } from "node:child_process";
import { cp, mkdtemp, rm } from "node:fs/promises";
import { createServer, type AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { expect, type Page } from "@playwright/test";

const FIXTURE_DIR = resolve(__dirname, "fixtures/data");
const SERVER_ENTRY = resolve(__dirname, "../server/src/index.ts");

async function freePort() {
  return new Promise<number>((res, rej) => {
    const s = createServer();
    s.once("error", rej).listen(0, "127.0.0.1", () => {
      const p = (s.address() as AddressInfo).port;
      s.close((err) => (err ? rej(err) : res(p)));
    });
  });
}

async function startTempServer(dataDir: string) {
  const port = await freePort();
  const env = { ...process.env, DATA_DIR: dataDir, PORT: String(port) };
  const child = spawn(process.execPath, [SERVER_ENTRY], {
    env,
    // stderr says why a server exited.
    stdio: ["ignore", "ignore", "inherit"],
  });
  const close = () =>
    child.exitCode !== null
      ? Promise.resolve()
      : new Promise<void>((r) => child.once("exit", () => r()).kill("SIGTERM"));
  const url = `http://127.0.0.1:${port}`;
  const ready = async () => {
    if (child.exitCode !== null)
      throw new Error(`Server exited: ${child.exitCode}`);
    return (await fetch(`${url}/api/worlds`).catch(() => null))?.status;
  };
  try {
    await expect.poll(ready).toBe(200);
  } catch (err) {
    await close();
    throw err;
  }
  return { url, close };
}

/**
 * Copies the e2e fixtures to a fresh temp dir, starts a server on it, and
 * proxies the page's `/api/*` calls to that server while `run` executes.
 * `run` receives the temp data dir so the test can edit files on disk.
 * The server and the temp dir are removed afterwards.
 */
export async function withTempServer(
  page: Page,
  tempPrefix: string,
  run: (dataDir: string) => Promise<void>,
) {
  const dataDir = await mkdtemp(join(tmpdir(), tempPrefix));
  let server: Awaited<ReturnType<typeof startTempServer>> | undefined;
  try {
    await cp(FIXTURE_DIR, dataDir, { recursive: true });
    server = await startTempServer(dataDir);
    const apiBase = server.url;
    // By path: a `**/api/**` glob would also take the web module `src/api/`.
    const isApi = (url: URL) => url.pathname.startsWith("/api/");
    await page.route(isApi, async (route) => {
      const { pathname, search } = new URL(route.request().url());
      const url = `${apiBase}${pathname}${search}`;
      await route.fulfill({
        // The server may close an idle keep-alive socket just as it is reused
        // ("socket hang up"): retry the connection reset.
        response: await route.fetch({ url, maxRetries: 3 }),
      });
    });
    await run(dataDir);
  } finally {
    // The page may still be fetching (translations after a refresh): stop
    // proxying first, or closing the server resets the in-flight request.
    // The page may already be closed after a timeout.
    await page.unrouteAll({ behavior: "ignoreErrors" }).catch(() => {});
    await server?.close();
    await rm(dataDir, { recursive: true, force: true });
  }
}
