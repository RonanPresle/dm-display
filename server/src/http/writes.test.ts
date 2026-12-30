import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { canonicalJson } from "../storage/writer.ts";
import { createAppServer } from "./app.ts";
import { repoFile, validated } from "./test/contract.ts";

const FILE = "common/talents.json";
let dataDir = "";
let base = "";
let server: Server;
beforeEach(async () => {
  dataDir = await mkdtemp(join(tmpdir(), "dm-talent-writes-"));
  await cp(repoFile("e2e/fixtures/data"), dataDir, { recursive: true });
  server = createAppServer(dataDir);
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterEach(async () => {
  await new Promise<void>((r) => server.close(() => r()));
  await rm(dataDir, { recursive: true, force: true });
});

const text = (path = FILE) => readFile(join(dataDir, path), "utf8");
const entries = async (path = FILE): Promise<{ id: string }[]> =>
  JSON.parse(await text(path)).entries;
/** The catalog rewritten canonically, to compare bytes after a write. */
async function canonical() {
  const doc = JSON.parse(await text());
  await writeFile(join(dataDir, FILE), canonicalJson(doc));
  return doc;
}

const talent = {
  tier: 2,
  activation: "passive",
  ranked: false,
  name: { fr: "Œil vif", en: "Keen Eye" },
  description: { fr: "Vise bien.", en: "" },
};

async function send(
  operationId: string,
  method: string,
  path: string,
  body?: unknown,
  etag?: string | null,
) {
  const headers: Record<string, string> = {};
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
}
const create = (body: unknown = talent) =>
  send("createTalent", "POST", "/api/talents", body);

describe("talent writes", () => {
  it("creates one: 201, Location, ETag, Free text packed", async () => {
    const doc = await canonical();
    const made = await create();
    const stored = {
      id: "oeil-vif",
      ...talent,
      description: "Vise bien.",
    };
    expect(made.status).toBe(201);
    expect(made.headers.get("location")).toBe("/api/talents/oeil-vif");
    expect(made.body).toEqual({ talent: stored, warnings: [] });
    expect(await text()).toBe(
      canonicalJson({ ...doc, entries: [...doc.entries, stored] }),
    );
    const read = await fetch(`${base}/api/talents/oeil-vif`);
    expect(made.headers.get("etag")).toBe(read.headers.get("etag"));
  });

  it("replaces one, leaving the other entries as they were", async () => {
    const etag = (await create()).headers.get("etag");
    const doc = await canonical();
    const next = { id: "oeil-vif", ...talent, tier: 3, name: { en: "Eye" } };
    const url = "/api/talents/oeil-vif";
    const saved = await send("replaceTalent", "PUT", url, next, etag);
    expect(saved.status).toBe(200);
    const stored = { ...next, description: "Vise bien." };
    expect(saved.headers.get("etag")).not.toBe(etag);
    expect(await text()).toBe(
      canonicalJson({ ...doc, entries: doc.entries.with(-1, stored) }),
    );
    const stale = await send("replaceTalent", "PUT", url, next, etag);
    expect(stale.status).toBe(412);
    expect(stale.body.error.code).toBe("preconditionFailed");
    expect(stale.headers.get("etag")).toBe(saved.headers.get("etag"));
  });

  it("deletes one into .trash/", async () => {
    const before = await canonical();
    const made = await create();
    const etag = made.headers.get("etag");
    const url = "/api/talents/oeil-vif";
    const gone = await send("deleteTalent", "DELETE", url, undefined, etag);
    expect(gone.status).toBe(204);
    expect(await text()).toBe(canonicalJson(before));
    expect(await entries(`.trash/${FILE}`)).toEqual([made.body.talent]);
  });

  it("saves an unresolved Reference with a warning", async () => {
    const made = await create({ ...talent, description: "[[states:nope]]" });
    expect(made.status).toBe(201);
    expect(made.body.warnings).toEqual([
      { path: FILE, code: "unknownRule", params: { ref: "states:nope" } },
    ]);
  });

  it.each([
    [
      "blank required Free text",
      { ...talent, name: { fr: " ", en: "" } },
      [{ path: "/name", code: "invalidField", params: { field: "name" } }],
    ],
    [
      "a tier out of range",
      { ...talent, tier: 6 },
      [{ path: "/tier", code: "tooBig", params: { field: "tier" } }],
    ],
    [
      "a body that is not an object",
      "[]",
      [{ path: "", code: "fileNotObject", params: {} }],
    ],
    [
      "text that is not JSON",
      "{",
      [{ path: "", code: "invalidJson", params: { line: 1, column: 2 } }],
    ],
  ])("refuses %s with 400 invalidBody", async (_, body, issues) => {
    const before = await text();
    const refused = await create(body);
    expect(refused.status).toBe(400);
    expect(refused.body).toEqual({
      error: { code: "invalidBody", params: {} },
      issues,
    });
    expect(await text()).toBe(before);
  });

  it("refuses to change an id", async () => {
    const etag = (await create()).headers.get("etag");
    const body = { ...talent, id: "other" };
    const url = "/api/talents/oeil-vif";
    const refused = await send("replaceTalent", "PUT", url, body, etag);
    expect(refused.body.issues).toEqual([
      { path: "/id", code: "invalidValue", params: { field: "id" } },
    ]);
  });
});
