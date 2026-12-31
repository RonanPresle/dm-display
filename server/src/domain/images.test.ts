import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  symlink,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { IMAGE_MAX_BYTES, IMAGE_TYPES } from "@dm-display/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { COMMON_SCOPE, scopeOf } from "../storage/layout.ts";
import { createImage, type Upload } from "./images.ts";
import { imageBytes, pngOfSize } from "./test/images.ts";

let dataDir = "";
beforeEach(async () => {
  dataDir = await mkdtemp(join(tmpdir(), "dm-images-"));
  await mkdir(join(dataDir, "worlds", "eldoria"), { recursive: true });
});
afterEach(() => rm(dataDir, { recursive: true, force: true }));

const upload = (part: Partial<Upload> = {}): Upload => ({
  bytes: pngOfSize(8),
  type: "image/png",
  name: "Old Map.png",
  ...part,
});
const create = (part?: Partial<Upload>, scope = COMMON_SCOPE) =>
  createImage(dataDir, scope, "illustrations", upload(part));
const folder = () => join(dataDir, "common", "images", "illustrations");

describe("createImage", () => {
  it.each([...new Set(Object.values(IMAGE_TYPES))])(
    "accepts the magic number of %s and no other type's bytes",
    async (type) => {
      const ext = Object.keys(IMAGE_TYPES).find((e) => IMAGE_TYPES[e] === type);
      const bytes = imageBytes[type];
      expect(await create({ bytes, type, name: `a${ext}` })).toEqual({
        ok: true,
        path: `illustrations/a${ext}`,
      });
      const other = type === "image/png" ? "image/gif" : "image/png";
      expect(
        await create({ bytes: imageBytes[other], type, name: `b${ext}` }),
      ).toEqual({ ok: false, code: "imageTypeMismatch" });
    },
  );

  it("refuses a written extension that is not the declared type's", async () => {
    const bytes = imageBytes["image/jpeg"];
    expect(await create({ bytes, type: "image/jpeg" })).toEqual({
      ok: false,
      code: "imageTypeMismatch",
    });
    await expect(readdir(folder())).rejects.toThrow("ENOENT");
  });

  it.each([
    ["Old Map.PNG", "old-map.png"],
    ["Dr. Strange", "dr-strange.png"],
    ["../../escape", "escape.png"],
    ["", "image.png"],
  ])("names the file of %j %s", async (name, file) => {
    expect(await create({ name })).toEqual({
      ok: true,
      path: `illustrations/${file}`,
    });
    expect(await readFile(join(folder(), file))).toEqual(
      imageBytes["image/png"],
    );
  });

  it("never overwrites: a clash gets -2, then -3", async () => {
    const made = await Promise.all([create(), create(), create()]);
    expect(
      made
        .map((m) => m.ok && m.path)
        .toSorted((a, b) => String(a).localeCompare(String(b))),
    ).toEqual([
      "illustrations/old-map-2.png",
      "illustrations/old-map-3.png",
      "illustrations/old-map.png",
    ]);
    expect(await readdir(folder())).toHaveLength(3);
  });

  it.each([
    [IMAGE_MAX_BYTES - 1, true],
    [IMAGE_MAX_BYTES, true],
    [IMAGE_MAX_BYTES + 1, false],
    [IMAGE_MAX_BYTES * 2, false],
  ])("takes %i bytes: %s", async (size, ok) => {
    expect(await create({ bytes: pngOfSize(size) })).toMatchObject(
      ok ? { ok } : { ok, code: "payloadTooLarge" },
    );
  });

  it("writes in the World's images, and only for a World that exists", async () => {
    expect(await create({}, scopeOf("eldoria"))).toMatchObject({ ok: true });
    expect(await create({}, scopeOf("nowhere"))).toEqual({
      ok: false,
      code: "notFound",
    });
    expect(await readdir(join(dataDir, "worlds"))).toEqual(["eldoria"]);
  });

  it("refuses a folder that a symlink takes out of DATA_DIR", async () => {
    const outside = await mkdtemp(join(tmpdir(), "dm-outside-"));
    await mkdir(join(dataDir, "common", "images"), { recursive: true });
    await symlink(outside, folder());
    expect(await create()).toEqual({ ok: false, code: "forbidden" });
    expect(await readdir(outside)).toEqual([]);
    await rm(outside, { recursive: true, force: true });
  });
});
