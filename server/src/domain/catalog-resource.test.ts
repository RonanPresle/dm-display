import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { OFFICIAL_TALENTS } from "@dm-display/shared";
import { afterAll, beforeAll, expect, it } from "vitest";
import { entryEtag } from "../storage/etag.ts";
import { getEntry, ILLUSTRATIONS, TALENTS } from "./catalog-resource.ts";
import { openContent } from "./content.ts";
import { getNpc } from "./npcs.ts";

const talent = {
  id: "mine",
  tier: 1,
  activation: "passive",
  ranked: false,
  name: "Mine",
  description: "d",
};
const map = { id: "map", file: "a.png", title: "Map", category: "map" };

let dataDir = "";
beforeAll(async () => {
  dataDir = await mkdtemp(join(tmpdir(), "dm-resource-"));
  const world = join(dataDir, "worlds", "w");
  await mkdir(join(world, "images"), { recursive: true });
  await mkdir(join(world, "npcs"), { recursive: true });
  await mkdir(join(dataDir, "common"), { recursive: true });
  await writeFile(
    join(dataDir, "common", "talents.json"),
    JSON.stringify({ entries: [talent] }),
  );
  await writeFile(join(world, "images", "a.png"), "png");
  await writeFile(
    join(world, "illustrations.json"),
    JSON.stringify({ entries: [map] }),
  );
  await writeFile(join(world, "npcs", "broken.json"), "{");
});
afterAll(() => rm(dataDir, { recursive: true, force: true }));

it("reads a Custom entry in its data-file shape, with its stored ETag", async () => {
  expect(
    await getEntry(TALENTS, openContent(dataDir), "mine", undefined),
  ).toEqual({
    ok: true,
    entity: talent,
    etag: entryEtag(talent),
    warnings: [],
  });
});

it("reads an Official entry without an ETag", async () => {
  const id = OFFICIAL_TALENTS[0]?.id ?? "";
  const got = await getEntry(TALENTS, openContent(dataDir), id, undefined);
  expect(got).toMatchObject({ ok: true, entity: { id }, etag: undefined });
});

it("names an Illustration's World beside its catalog entry", async () => {
  expect(
    await getEntry(ILLUSTRATIONS, openContent(dataDir), "map", undefined),
  ).toMatchObject({
    entity: { ...map, world: "w" },
    etag: entryEtag(map),
  });
});

it("reads an Illustration with no image, with its warning", async () => {
  const file = join(dataDir, "worlds/w/illustrations.json");
  const lost = { ...map, id: "lost", file: "gone.png" };
  await writeFile(file, JSON.stringify({ entries: [map, lost] }));
  expect(
    await getEntry(ILLUSTRATIONS, openContent(dataDir), "lost", undefined),
  ).toMatchObject({
    entity: { ...lost, world: "w" },
    etag: entryEtag(lost),
    warnings: [{ code: "illustrationFileMissing" }],
  });
});

it("answers notFound for an unknown id, World or broken NPC file", async () => {
  const content = openContent(dataDir);
  const missing = { ok: false, code: "notFound" };
  expect(await getEntry(TALENTS, content, "nope", undefined)).toEqual(missing);
  expect(await getNpc(content, "nowhere", "broken")).toEqual(missing);
  expect(await getNpc(content, "w", "broken")).toEqual(missing);
});
