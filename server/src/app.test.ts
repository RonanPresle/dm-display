import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { request, type IncomingHttpHeaders, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createAppServer } from "./app.ts";

const tempDirs: string[] = [];
const servers: Server[] = [];

async function makeTempDir(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "dm-display-app-"));
  tempDirs.push(dir);
  return dir;
}

async function startServer(dataDir?: string): Promise<number> {
  const server = createAppServer(dataDir);
  servers.push(server);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  return (server.address() as AddressInfo).port;
}

function send(port: number, path: string, method = "GET") {
  return new Promise<{
    status: number;
    headers: IncomingHttpHeaders;
    body: string;
  }>((resolve, reject) => {
    const req = request(
      { hostname: "127.0.0.1", port, path, method },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (c: Buffer) => chunks.push(c));
        res.on("end", () =>
          resolve({
            status: res.statusCode ?? 0,
            headers: res.headers,
            body: Buffer.concat(chunks).toString("utf8"),
          }),
        );
      },
    );
    req.on("error", reject);
    req.end();
  });
}

afterEach(async () => {
  await Promise.all([
    ...servers
      .splice(0)
      .map((s) => new Promise<void>((r) => s.close(() => r()))),
    ...tempDirs.splice(0).map((d) => rm(d, { recursive: true, force: true })),
  ]);
});

const validNpc = {
  name: "Guard",
  type: "rival",
  characteristics: {
    brawn: 3,
    agility: 2,
    intellect: 2,
    cunning: 2,
    willpower: 2,
    presence: 2,
  },
  soak: 4,
  woundThreshold: 12,
  defense: { melee: 1, ranged: 0 },
};

describe("createAppServer", () => {
  it("GET /api/data returns 200 with worlds, valid NPCs, warnings, and no-store", async () => {
    const root = await makeTempDir();
    await mkdir(join(root, "eldoria", "npcs"), { recursive: true });
    await writeFile(join(root, "eldoria", "scenario.md"), "# Intro");
    await writeFile(
      join(root, "eldoria", "npcs", "guard.json"),
      JSON.stringify(validNpc),
    );
    await writeFile(join(root, "eldoria", "npcs", "bad.json"), "{");

    const port = await startServer(root);
    const res = await send(port, "/api/data");

    expect(res.status).toBe(200);
    expect(res.headers["cache-control"]).toBe("no-store");
    expect(res.headers["content-type"]).toContain("application/json");
    const data = JSON.parse(res.body);
    expect(data.worlds).toEqual([{ name: "eldoria", hasScenario: true }]);
    expect(data.npcs.map((n: { id: string }) => n.id)).toEqual([
      "eldoria/guard",
    ]);
    expect(data.warnings).toHaveLength(1);
  });

  it("GET /api/data returns 503 with error when DATA_DIR is missing", async () => {
    const port = await startServer(join(await makeTempDir(), "missing"));
    const res = await send(port, "/api/data");
    expect(res.status).toBe(503);
    expect(JSON.parse(res.body)).toEqual({ error: expect.any(String) });
  });

  it("rejects non-GET methods with 405 and Allow: GET", async () => {
    const port = await startServer(await makeTempDir());
    const res = await send(port, "/api/data", "POST");
    expect(res.status).toBe(405);
    expect(res.headers.allow).toBe("GET");
    expect(JSON.parse(res.body)).toEqual({ error: "Method not allowed" });
  });

  it("returns 404 JSON for unknown routes", async () => {
    const port = await startServer(await makeTempDir());
    const res = await send(port, "/api/unknown");
    expect(res.status).toBe(404);
    expect(JSON.parse(res.body)).toEqual({ error: "Not found" });
  });

  it("GET /api/worlds/:world/scenario returns 200 markdown with no-store", async () => {
    const root = await makeTempDir();
    await mkdir(join(root, "iron vale"), { recursive: true });
    await writeFile(join(root, "iron vale", "scenario.md"), "# Session 1\nHi");
    const port = await startServer(root);
    const res = await send(port, "/api/worlds/iron%20vale/scenario");
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toBe("text/markdown; charset=utf-8");
    expect(res.headers["cache-control"]).toBe("no-store");
    expect(res.body).toBe("# Session 1\nHi");
  });

  it("GET /api/worlds/:world/scenario returns 404 for missing world, missing file, or dir", async () => {
    const root = await makeTempDir();
    await mkdir(join(root, "empty-world"));
    await mkdir(join(root, "dir-world", "scenario.md"), { recursive: true });
    const port = await startServer(root);
    for (const world of ["missing", "empty-world", "dir-world"]) {
      const res = await send(port, `/api/worlds/${world}/scenario`);
      expect(res.status).toBe(404);
      expect(JSON.parse(res.body)).toEqual({ error: expect.any(String) });
    }
  });

  it("GET /api/worlds/:world/scenario returns 503 when DATA_DIR is missing", async () => {
    const port = await startServer(join(await makeTempDir(), "missing"));
    const res = await send(port, "/api/worlds/eldoria/scenario");
    expect(res.status).toBe(503);
    expect(JSON.parse(res.body)).toEqual({ error: expect.any(String) });
  });

  it("rejects path traversal and invalid segments with 400 without leaking files", async () => {
    const parent = await makeTempDir();
    const root = join(parent, "data");
    await mkdir(join(root, ".hidden"), { recursive: true });
    await mkdir(join(root, "a", "b"), { recursive: true });
    await writeFile(join(parent, "scenario.md"), "SECRET");
    await writeFile(join(root, ".hidden", "scenario.md"), "SECRET");
    await writeFile(join(root, "a", "b", "scenario.md"), "SECRET");
    const port = await startServer(root);
    const bad = [
      "..",
      "%2e%2e",
      "a%2fb",
      "a%5cb",
      ".hidden",
      "a%00b",
      "%ZZ",
      "",
    ];
    for (const seg of bad) {
      const res = await send(port, `/api/worlds/${seg}/scenario`);
      expect(res.status).toBe(400);
      expect(res.body).not.toContain("SECRET");
    }
  });

  it("rejects scenario.md symlink pointing outside DATA_DIR with 403", async () => {
    const outside = join(await makeTempDir(), "secret.md");
    await writeFile(outside, "TOP-SECRET");
    const root = await makeTempDir();
    await mkdir(join(root, "escape"));
    await symlink(outside, join(root, "escape", "scenario.md"));
    const port = await startServer(root);
    const res = await send(port, "/api/worlds/escape/scenario");
    expect(res.status).toBe(403);
    expect(res.body).not.toContain("TOP-SECRET");
  });
});
