import * as fs from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { IMAGE_TYPES } from "./app.ts";
import {
  readIllustrations,
  scanIllustrations,
} from "./illustrations-scanner.ts";
import { ILLUSTRATION_EXTENSIONS } from "@dm-display/shared";

const dirs: string[] = [];
afterEach(async () => {
  const o = { recursive: true, force: true };
  for (const d of dirs.splice(0)) await fs.rm(d, o);
});

const COMMON_CATALOG = "common/illustrations.json";
const map = {
  id: "tavern-map",
  file: "tavern.png",
  title: { fr: "La taverne", en: "The tavern" },
  category: "map",
};
const lore = {
  id: "old-tale",
  file: "tale.jpg",
  title: "Un conte",
  category: "lore",
};

async function put(root: string, path: string, content: unknown) {
  const full = join(root, path);
  await fs.mkdir(dirname(full), { recursive: true });
  const text = typeof content === "string" ? content : JSON.stringify(content);
  await fs.writeFile(full, text);
}
/** A DATA_DIR with the given files; an image is created for each `images/` path. */
async function dataDir(files: Record<string, unknown> = {}) {
  const root = await fs.mkdtemp(join(tmpdir(), "dm-illus-"));
  dirs.push(root);
  await fs.mkdir(join(root, "common"), { recursive: true });
  for (const [path, content] of Object.entries(files))
    await put(root, path, content);
  return root;
}
const img = (...paths: string[]) =>
  Object.fromEntries(paths.map((p) => [p, "x"]));
const load = (files?: Record<string, unknown>) =>
  dataDir(files).then(readIllustrations);

describe("readIllustrations", () => {
  it("gives nothing, and no warning, when no scope has a catalog", async () => {
    expect(await load()).toEqual({ illustrations: [], warnings: [] });
    expect(await load({ "worlds/eldoria/scenario.md": "x" })).toEqual({
      illustrations: [],
      warnings: [],
    });
  });

  it("reads Common and every World, each Illustration carrying its world", async () => {
    const res = await load({
      [COMMON_CATALOG]: { $schema: "../s.json", entries: [map] },
      "common/images/tavern.png": "x",
      "worlds/eldoria/illustrations.json": { entries: [lore] },
      "worlds/eldoria/images/tale.jpg": "x",
    });
    expect(res.warnings).toEqual([]);
    expect(res.illustrations).toEqual([
      { ...map, world: null, unresolvable: false },
      { ...lore, world: "eldoria", unresolvable: false },
    ]);
  });

  it("warns once on unreadable JSON and drops that scope only", async () => {
    const res = await load({
      [COMMON_CATALOG]: "{",
      "worlds/eldoria/illustrations.json": { entries: [lore] },
      "worlds/eldoria/images/tale.jpg": "x",
    });
    expect(res.warnings).toEqual([
      expect.objectContaining({ path: COMMON_CATALOG, code: "invalidJson" }),
    ]);
    expect(res.illustrations.map((i) => i.id)).toEqual(["old-tale"]);
  });

  it("warns on a top-level array and on a folder named illustrations.json", async () => {
    const root = await dataDir({
      [COMMON_CATALOG]: [map],
      "worlds/w/illustrations.json/keep": "x",
    });
    const res = await readIllustrations(root);
    expect(res.illustrations).toEqual([]);
    expect(res.warnings.map((w) => w.path).sort()).toEqual([
      COMMON_CATALOG,
      "worlds/w/illustrations.json",
    ]);
    expect(res.warnings).toContainEqual({
      path: "worlds/w/illustrations.json",
      code: "notAFile",
      params: {},
    });
  });

  it.each([
    ["a missing field", { ...map, title: undefined }, "entries.0.title"],
    [
      "an unknown category",
      { ...map, category: "monster" },
      "entries.0.category",
    ],
    ["a bad id", { ...map, id: "Tavern Map" }, "entries.0.id"],
    [
      "a disallowed extension",
      { ...map, file: "tavern.svg" },
      "entries.0.file",
    ],
    ["`..` in file", { ...map, file: "../x/tavern.png" }, "entries.0.file"],
  ])(
    "drops an entry with %s, with a warning on its field",
    async (_, bad, field) => {
      const res = await load({
        [COMMON_CATALOG]: { entries: [bad, lore] },
        ...img("common/images/tavern.png", "common/images/tale.jpg"),
      });
      expect(res.illustrations.map((i) => i.id)).toEqual(["old-tale"]);
      expect(res.warnings).toEqual([
        expect.objectContaining({
          path: COMMON_CATALOG,
          params: expect.objectContaining({ field }),
        }),
      ]);
    },
  );

  it("names the unsafe file code for `..` and a bad extension", async () => {
    const res = await load({
      [COMMON_CATALOG]: {
        entries: [
          { ...map, file: "../a.png" },
          { ...lore, file: "a.svg" },
        ],
      },
    });
    expect(res.warnings.map((w) => w.code)).toEqual([
      "unsafeIllustrationFile",
      "unsafeIllustrationFile",
    ]);
  });

  it("drops an entry whose file is missing from the scope's images folder", async () => {
    const res = await load({
      [COMMON_CATALOG]: { entries: [map, lore] },
      // present only in another scope: does not count
      "worlds/w/images/tavern.png": "x",
      "common/images/tale.jpg": "x",
    });
    expect(res.illustrations.map((i) => i.id)).toEqual(["old-tale"]);
    expect(res.warnings).toEqual([
      {
        path: COMMON_CATALOG,
        code: "illustrationFileMissing",
        params: { field: "entries.0.file", file: "tavern.png" },
      },
    ]);
  });

  it("drops an entry whose file is a symlink leaving the images folder", async () => {
    const root = await dataDir({
      [COMMON_CATALOG]: { entries: [map] },
      "secret.png": "x",
    });
    await fs.mkdir(join(root, "common/images"));
    await fs.symlink(
      join(root, "secret.png"),
      join(root, "common/images/tavern.png"),
    );
    const res = await readIllustrations(root);
    expect(res.illustrations).toEqual([]);
    expect(res.warnings.map((w) => w.code)).toEqual(["unsafeIllustrationFile"]);
  });

  it("keeps both entries of a duplicate id, flags them, and warns on each", async () => {
    const twin = { ...lore, id: "tavern-map" };
    const res = await load({
      [COMMON_CATALOG]: { entries: [map, lore] },
      "worlds/w/illustrations.json": { entries: [twin] },
      ...img(
        "common/images/tavern.png",
        "common/images/tale.jpg",
        "worlds/w/images/tale.jpg",
      ),
    });
    expect(
      res.illustrations.map((i) => [i.id, i.world, i.unresolvable]),
    ).toEqual([
      ["tavern-map", null, true],
      ["old-tale", null, false],
      ["tavern-map", "w", true],
    ]);
    expect(res.warnings).toEqual([
      {
        path: COMMON_CATALOG,
        code: "duplicateIllustrationId",
        params: { field: "entries.0.id", id: "tavern-map" },
      },
      {
        path: "worlds/w/illustrations.json",
        code: "duplicateIllustrationId",
        params: { field: "entries.0.id", id: "tavern-map" },
      },
    ]);
  });

  it("does not count a dropped entry in a duplicate", async () => {
    const res = await load({
      [COMMON_CATALOG]: { entries: [map] },
      "worlds/w/illustrations.json": { entries: [{ ...map, category: "x" }] },
      ...img("common/images/tavern.png"),
    });
    expect(res.illustrations.map((i) => i.unresolvable)).toEqual([false]);
  });
});

describe("scanIllustrations", () => {
  it("fails like every endpoint when DATA_DIR is not set", async () => {
    expect(await scanIllustrations(undefined)).toEqual({
      ok: false,
      error: { code: "dataDirNotConfigured", params: {} },
    });
  });
});

it("allows the extensions the image route serves", () => {
  expect([...ILLUSTRATION_EXTENSIONS].sort()).toEqual(
    Object.keys(IMAGE_TYPES).sort(),
  );
});
