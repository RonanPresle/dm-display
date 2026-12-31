/** A server over a copy of the fixtures, for the tests of the writes. */
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect } from "vitest";
import { canonicalJson } from "../../storage/writer.ts";
import { createAppServer } from "../app.ts";
import { repoFile, validated } from "./contract.ts";

/** Call at the top of a test file: each test gets its own DATA_DIR. */
export function writeServer() {
  let dataDir = "";
  let base = "";
  let server: Server;
  beforeEach(async () => {
    dataDir = await mkdtemp(join(tmpdir(), "dm-writes-"));
    await cp(repoFile("e2e/fixtures/data"), dataDir, { recursive: true });
    server = createAppServer(dataDir);
    await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  afterEach(async () => {
    await new Promise<void>((r) => server.close(() => r()));
    await rm(dataDir, { recursive: true, force: true });
  });

  const text = (path: string) => readFile(join(dataDir, path), "utf8");

  /** A POST of raw bytes; its response is checked unless `method` differs. */
  const upload = async (
    operationId: string,
    path: string,
    body: Buffer,
    type: string,
    { method } = { method: "POST" },
  ) => {
    const res = await fetch(base + path, {
      method,
      headers: { "Content-Type": type },
      body: new Uint8Array(body),
    });
    if (method === "POST")
      expect(await validated(operationId, res)).toMatchObject({ errors: null });
    return { status: res.status, headers: res.headers, body: await res.json() };
  };

  return {
    upload,
    text,
    root: () => dataDir,
    /** Any request, outside the contract check. */
    request: (path: string, init: RequestInit) => fetch(base + path, init),
    entries: async (path: string): Promise<{ id: string }[]> =>
      JSON.parse(await text(path)).entries,
    /** The file rewritten canonically, to compare bytes after a write. */
    canonical: async (path: string) => {
      const doc = JSON.parse(await text(path));
      await writeFile(join(dataDir, path), canonicalJson(doc));
      return doc;
    },
    /** A plain GET, outside the contract check. */
    get: (path: string) => fetch(base + path),
    /** A request whose response must match `operationId` in `openapi.json`. */
    send: async (
      operationId: string,
      method: string,
      path: string,
      body?: unknown,
      etag?: string | null,
      also: Record<string, string> = {},
    ) => {
      const headers: Record<string, string> = { ...also };
      if (body !== undefined) headers["Content-Type"] = "application/json";
      if (etag) headers["If-Match"] = etag;
      const res = await fetch(base + path, {
        method,
        headers,
        ...(body !== undefined && {
          body: typeof body === "string" ? body : JSON.stringify(body),
        }),
      });
      expect(await validated(operationId, res)).toMatchObject({ errors: null });
      return {
        status: res.status,
        headers: res.headers,
        body: res.status === 204 ? null : await res.json(),
      };
    },
  };
}
