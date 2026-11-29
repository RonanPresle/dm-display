import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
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

  it("discovers sorted world directories and ignores files and hidden entries", async () => {
    const root = await makeTempDir();
    await mkdir(join(root, "zephyr"));
    await mkdir(join(root, "alder"));
    await mkdir(join(root, ".hidden"));
    await writeFile(join(root, "readme.txt"), "top-level file");
    await writeFile(join(root, ".DS_Store"), "");

    expect(await scanDataDir(root)).toEqual({
      ok: true,
      data: {
        worlds: [
          { name: "alder", hasScenario: false },
          { name: "zephyr", hasScenario: false },
        ],
        npcs: [],
        warnings: [],
      },
    });
  });

  it("records hasScenario true only when scenario.md is a regular file", async () => {
    const root = await makeTempDir();
    const outside = join(await makeTempDir(), "secret.md");
    await writeFile(outside, "# Secret");
    await mkdir(join(root, "alpha"));
    await writeFile(join(root, "alpha", "scenario.md"), "# Intro");
    await mkdir(join(root, "beta"));
    await mkdir(join(root, "gamma", "scenario.md"), { recursive: true });
    await mkdir(join(root, "delta"));
    await symlink(outside, join(root, "delta", "scenario.md"));

    expect(await scanDataDir(root)).toEqual({
      ok: true,
      data: {
        worlds: [
          { name: "alpha", hasScenario: true },
          { name: "beta", hasScenario: false },
          { name: "delta", hasScenario: false },
          { name: "gamma", hasScenario: false },
        ],
        npcs: [],
        warnings: [],
      },
    });
  });
});
