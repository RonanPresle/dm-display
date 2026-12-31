import * as fs from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { entryEtag } from "../storage/etag.ts";
import { canonicalJson } from "../storage/writer.ts";
import { ILLUSTRATIONS, type IllustrationEntity } from "./catalog-resource.ts";
import {
  createIllustration,
  deleteEntry,
  replaceEntryOf,
} from "./catalog-writes.ts";

let root = "";
const COMMON = "common/illustrations.json";
const WORLD = "worlds/w/illustrations.json";
const map = {
  file: "a.png",
  title: "Map",
  category: "map" as const,
};
const entry = (id: string) => ({ id, ...map });

const put = (path: string, ...entries: object[]) =>
  fs.writeFile(join(root, path), canonicalJson({ entries }));
const ids = async (path: string) => {
  const doc = JSON.parse(await fs.readFile(join(root, path), "utf8"));
  return doc.entries.map((e: { id: string }) => e.id);
};

beforeEach(async () => {
  root = await fs.mkdtemp(join(tmpdir(), "dm-illustrations-"));
  for (const scope of ["common", "worlds/w"]) {
    await fs.mkdir(join(root, scope, "images"), { recursive: true });
    await fs.writeFile(join(root, scope, "images/a.png"), "x");
  }
});
afterEach(() => fs.rm(root, { recursive: true, force: true }));

const create = async (world: string | null) => {
  const made = await createIllustration(root, { ...map, world });
  if (!made.ok) throw new Error(made.code);
  return made;
};

describe("createIllustration", () => {
  it("writes the World's catalog, the World staying out of the file", async () => {
    const made = await create("w");
    expect(made).toMatchObject({ entity: { id: "map", world: "w" } });
    expect(await fs.readFile(join(root, WORLD), "utf8")).toBe(
      canonicalJson({ entries: [entry("map")] }),
    );
  });

  it("takes no id that any scope holds or has deleted", async () => {
    await put(WORLD, entry("map"));
    await fs.mkdir(join(root, ".trash/common"), { recursive: true });
    await put(`.trash/${COMMON}`, entry("map-2"));
    expect((await create(null)).entity.id).toBe("map-3");
  });

  it("saves a file that does not exist, with a warning", async () => {
    const value = { ...map, file: "gone.png", world: null };
    const made = await createIllustration(root, value);
    expect(made).toMatchObject({
      ok: true,
      warnings: [{ path: COMMON, code: "illustrationFileMissing" }],
    });
    if (!made.ok) return;
    const again = await replaceEntryOf(
      ILLUSTRATIONS,
      root,
      { ...value, id: "map" },
      made.etag,
      undefined,
    );
    expect(again.ok).toBe(true);
  });

  it("refuses an unknown World", async () => {
    const made = await createIllustration(root, { ...map, world: "nowhere" });
    expect(made).toEqual({ ok: false, code: "notFound" });
    await expect(fs.access(join(root, "worlds/nowhere"))).rejects.toThrow(
      "ENOENT",
    );
  });
});

describe("a move between scopes", () => {
  const move = (value: IllustrationEntity, etag: string) =>
    replaceEntryOf(ILLUSTRATIONS, root, value, etag, undefined);

  it.each([
    ["w", null, WORLD, COMMON],
    [null, "w", COMMON, WORLD],
  ])("takes the entry from %s to %s", async (from, to, source, target) => {
    await put(source, entry("other"));
    const made = await create(from);
    const moved = await move({ ...made.entity, world: to }, made.etag);
    expect(moved).toMatchObject({ ok: true, entity: { world: to } });
    expect(await ids(source)).toEqual(["other"]);
    expect(await ids(target)).toEqual(["map"]);
  });

  it("changes neither catalog on a stale source ETag", async () => {
    await create("w");
    const stale = await move({ ...entry("map"), world: null }, "old");
    expect(stale).toMatchObject({ ok: false, code: "preconditionFailed" });
    expect(await ids(WORLD)).toEqual(["map"]);
    await expect(fs.access(join(root, COMMON))).rejects.toThrow("ENOENT");
  });

  it("keeps the source when the target cannot be written", async () => {
    const made = await create("w");
    await fs.writeFile(join(root, COMMON), "{");
    await expect(
      move({ ...made.entity, world: null }, made.etag),
    ).rejects.toThrow(COMMON);
    expect(await ids(WORLD)).toEqual(["map"]);
  });

  it("refuses an unknown World", async () => {
    const made = await create("w");
    const nowhere = { ...made.entity, world: "nowhere" };
    expect(await move(nowhere, made.etag)).toEqual({
      ok: false,
      code: "notFound",
    });
    expect(await ids(WORLD)).toEqual(["map"]);
  });

  it("refuses with idTaken when the twin is in the target", async () => {
    await put(COMMON, { ...entry("map"), title: "Other" });
    await put(WORLD, entry("map"));
    const common = { ...entry("map"), title: "Other" };
    // Of two with one id, Common's is the one a write names.
    const refused = await move({ ...common, world: "w" }, entryEtag(common));
    expect(refused).toEqual({ ok: false, code: "idTaken" });
    expect(await ids(COMMON)).toEqual(["map"]);
  });
});

it("trashes a World's entry under the same path", async () => {
  const made = await create("w");
  expect(
    await deleteEntry(ILLUSTRATIONS, root, "map", made.etag, undefined),
  ).toEqual({
    ok: true,
  });
  expect(await ids(WORLD)).toEqual([]);
  expect(await ids(`.trash/${WORLD}`)).toEqual(["map"]);
  await expect(fs.access(join(root, "worlds/w/images/a.png"))).resolves.toBe(
    undefined,
  );
});
