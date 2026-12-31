import * as fs from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { moveToTrash, NODE_FS, writeTextFile } from "./writer.ts";

let tmp: string;
let dataDir: string;
let outside: string;

beforeEach(async () => {
  tmp = await fs.mkdtemp(join(tmpdir(), "containment-"));
  dataDir = join(tmp, "data");
  outside = join(tmp, "outside");
  await fs.mkdir(join(dataDir, "common"), { recursive: true });
  await fs.mkdir(outside);
});
afterEach(() => fs.rm(tmp, { recursive: true, force: true }));

const link = (name: string) => fs.symlink(outside, join(dataDir, name));

describe("a write through a symlink that leaves DATA_DIR", () => {
  it("creates no folder and writes no file outside", async () => {
    await link("common/rules");

    await expect(
      writeTextFile(dataDir, "common/rules/new/states.json", "{}", null),
    ).rejects.toThrow("outside DATA_DIR");
    expect(await fs.readdir(outside)).toEqual([]);
  });

  it("does not trash into a .trash/ that leads outside", async () => {
    await fs.writeFile(join(dataDir, "common", "a.json"), "{}");
    await link(".trash");

    await expect(
      moveToTrash(dataDir, "common/a.json", NODE_FS),
    ).rejects.toThrow("outside DATA_DIR");
    expect(await fs.readdir(outside)).toEqual([]);
  });

  it("does not move a file that is outside to the trash", async () => {
    await fs.writeFile(join(outside, "a.json"), "{}");
    await link("common/npcs");

    await expect(
      moveToTrash(dataDir, "common/npcs/a.json", NODE_FS),
    ).rejects.toThrow("outside DATA_DIR");
    expect(await fs.readdir(outside)).toEqual(["a.json"]);
  });
});

it("writes when DATA_DIR is itself reached through a symlink", async () => {
  const alias = join(tmp, "alias");
  await fs.symlink(dataDir, alias);

  await writeTextFile(alias, "common/new/a.md", "a", null);

  expect(await fs.readdir(join(dataDir, "common", "new"))).toEqual(["a.md"]);
});
