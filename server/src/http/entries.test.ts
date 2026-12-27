import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { OFFICIAL_SKILLS } from "@dm-display/shared";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { entryEtag } from "../storage/etag.ts";
import { createAppServer } from "./app.ts";

const fixtures = fileURLToPath(
  new URL("../../../e2e/fixtures/data", import.meta.url),
);

let dataDir = "";
let base = "";
let server: Server;
beforeAll(async () => {
  dataDir = await mkdtemp(join(tmpdir(), "dm-entries-"));
  await cp(fixtures, dataDir, { recursive: true });
  server = createAppServer(dataDir);
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(async () => {
  await new Promise<void>((r) => server.close(() => r()));
  await rm(dataDir, { recursive: true, force: true });
});

const json = async (path: string) =>
  JSON.parse(await readFile(join(dataDir, path), "utf8"));
/** The ETag header of the catalog entry `id` as stored. */
const stored = async (path: string, id: string) => {
  const { entries } = await json(path);
  const raw = entries.find((e: { id: string }) => e.id === id);
  return `"${entryEtag(raw)}"`;
};
const get = async (path: string) => {
  const res = await fetch(base + path);
  return { etag: res.headers.get("etag"), body: await res.json() };
};

describe("single-entry GETs", () => {
  it.each([
    ["talents", "talent", "common/talents.json", "iron-stance"],
    ["skills", "skill", "common/skills.json", "lore"],
    ["states", "state", "common/rules/states.json", "prone"],
    ["qualities", "quality", "common/rules/qualities.json", "keen"],
    ["illustrations", "illustration", "common/illustrations.json", "realm-map"],
  ])(
    "gives one of the %s with the storage ETag",
    async (url, key, file, id) => {
      const { etag, body } = await get(`/api/${url}/${id}`);
      expect(body[key]).toMatchObject({ id });
      expect(body.warnings).toEqual([]);
      expect(etag).toBe(await stored(file, id));
    },
  );

  it("gives an NPC as its file holds it, with the file's ETag", async () => {
    const file = "worlds/eldoria/npcs/city-guard.json";
    const { etag, body } = await get("/api/worlds/eldoria/npcs/city-guard");
    const { $schema: _, ...raw } = await json(file);
    expect(body.npc).toMatchObject({ name: raw.name, portrait: raw.portrait });
    expect(body.npc).not.toHaveProperty("filename");
    expect(etag).toBe(`"${entryEtag(await json(file))}"`);
  });

  it("gives an Official entry no ETag", async () => {
    const id = OFFICIAL_SKILLS[0]?.id ?? "";
    const { etag, body } = await get(`/api/skills/${id}`);
    expect(body.skill.id).toBe(id);
    expect(etag).toBeNull();
  });

  it("returns 200 with the warnings of a text citing a missing Rule", async () => {
    await writeFile(
      join(dataDir, "common/skills.json"),
      JSON.stringify({
        entries: [
          {
            id: "sail",
            characteristic: "brawn",
            name: "Sail",
            description: "[[states:nope]]",
          },
        ],
      }),
    );
    const { body } = await get("/api/skills/sail");
    expect(body.warnings).toEqual([
      {
        path: "common/skills.json",
        code: "unknownRule",
        params: { ref: "states:nope" },
      },
    ]);
  });

  it("returns 200 with the warning of an NPC's unknown talent id", async () => {
    const raw = await json("worlds/eldoria/npcs/city-guard.json");
    await writeFile(
      join(dataDir, "worlds/eldoria/npcs/odd.json"),
      JSON.stringify({ ...raw, talents: [{ id: "ghost" }] }),
    );
    const { body } = await get("/api/worlds/eldoria/npcs/odd");
    expect(body.warnings).toContainEqual({
      path: "worlds/eldoria/npcs/odd.json",
      code: "unknownTalentId",
      params: { field: "talents.0.id", id: "ghost" },
    });
  });

  it.each([
    "/api/worlds/nowhere/npcs/city-guard",
    "/api/worlds/eldoria/npcs/broken",
  ])("answers 404 notFound on %s", async (path) => {
    const res = await fetch(base + path);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({
      error: { code: "notFound", params: {} },
    });
  });
});
