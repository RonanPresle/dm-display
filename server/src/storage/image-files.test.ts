import {
  mkdir,
  mkdtemp,
  readdir,
  realpath,
  rm,
  symlink,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createImageFile } from "./image-files.ts";

let tmp: string;
let dataDir: string;
let outside: string;

beforeEach(async () => {
  tmp = await realpath(await mkdtemp(join(tmpdir(), "image-files-")));
  dataDir = join(tmp, "data");
  outside = join(tmp, "outside");
  await mkdir(dataDir);
  await mkdir(outside);
});
afterEach(() => rm(tmp, { recursive: true, force: true }));

const create = () =>
  createImageFile(dataDir, { kind: "common" }, "illustrations", {
    stem: "map",
    ext: ".png",
    bytes: new Uint8Array([1]),
  });

describe("createImageFile", () => {
  it("creates nothing outside DATA_DIR through a symlinked folder", async () => {
    await mkdir(join(dataDir, "common"));
    await symlink(outside, join(dataDir, "common", "images"));

    expect(await create()).toEqual({ ok: false, code: "forbidden" });
    expect(await readdir(outside)).toEqual([]);
  });

  it("writes through a symlinked folder that stays in DATA_DIR", async () => {
    await mkdir(join(dataDir, "common"));
    await mkdir(join(dataDir, "shared"));
    await symlink(join(dataDir, "shared"), join(dataDir, "common", "images"));

    expect(await create()).toEqual({ ok: true, name: "map.png" });
    expect(await readdir(join(dataDir, "shared", "illustrations"))).toEqual([
      "map.png",
    ]);
  });
});
