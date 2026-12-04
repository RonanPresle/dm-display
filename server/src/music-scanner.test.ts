import { chmod, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { scanMusicDataDir } from "./music-scanner.ts";

const dirs: string[] = [];
async function mkDir() {
  const d = await mkdtemp(join(tmpdir(), "dm-m-"));
  dirs.push(d);
  return d;
}
afterEach(async () => {
  for (const d of dirs.splice(0)) await rm(d, { recursive: true, force: true });
});

describe("scanMusicDataDir", () => {
  it("returns error when DATA_DIR is undefined or blank", async () => {
    const expected = { ok: false, error: "DATA_DIR is not configured" };
    expect(await scanMusicDataDir(undefined)).toEqual(expected);
    expect(await scanMusicDataDir("")).toEqual(expected);
    expect(await scanMusicDataDir("   ")).toEqual(expected);
  });

  it("returns error when DATA_DIR does not exist", async () => {
    const missing = join(await mkDir(), "missing");
    expect(await scanMusicDataDir(missing)).toEqual({
      ok: false,
      error: expect.stringContaining("does not exist"),
    });
  });

  it("returns error when DATA_DIR is not a directory", async () => {
    const file = join(await mkDir(), "file.txt");
    await writeFile(file, "x");
    expect(await scanMusicDataDir(file)).toEqual({
      ok: false,
      error: expect.stringContaining("not a directory"),
    });
  });

  it("returns error when DATA_DIR is not readable", async () => {
    const dir = await mkDir();
    await chmod(dir, 0o000);
    try {
      expect(await scanMusicDataDir(dir)).toEqual({
        ok: false,
        error: expect.stringContaining("is not readable"),
      });
    } finally {
      await chmod(dir, 0o700);
    }
  });
});
