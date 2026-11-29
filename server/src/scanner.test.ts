import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { scanDataDir } from "./scanner.ts";

const tempDirs: string[] = [];

async function makeTempDir(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "dm-display-scanner-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(async () => {
  await Promise.all(
    tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })),
  );
});

describe("scanDataDir", () => {
  it("returns an error when DATA_DIR is undefined or blank", async () => {
    const expected = { ok: false, error: "DATA_DIR is not configured" };
    expect(await scanDataDir(undefined)).toEqual(expected);
    expect(await scanDataDir("")).toEqual(expected);
    expect(await scanDataDir("   ")).toEqual(expected);
  });

  it("returns an error when DATA_DIR does not exist", async () => {
    const missing = join(await makeTempDir(), "missing");
    expect(await scanDataDir(missing)).toEqual({
      ok: false,
      error: expect.stringContaining("does not exist"),
    });
  });

  it("returns an error when DATA_DIR is not a directory", async () => {
    const filePath = join(await makeTempDir(), "not-a-dir.txt");
    await writeFile(filePath, "hello");
    expect(await scanDataDir(filePath)).toEqual({
      ok: false,
      error: expect.stringContaining("not a directory"),
    });
  });
});
