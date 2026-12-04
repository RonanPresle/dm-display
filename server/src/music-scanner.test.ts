import { chmod, mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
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

const ID = "dQw4w9WgXcQ";
const entry = (title: string, url = `https://youtu.be/${ID}`) => ({
  title,
  url,
});
async function writeMusic(dir: string, value: unknown) {
  await mkdir(dir, { recursive: true });
  const s = typeof value === "string" ? value : JSON.stringify(value);
  await writeFile(join(dir, "music.json"), s);
}

const warn = (world: string, message: unknown) => ({
  world,
  filename: "music.json",
  message,
});
async function scanOk(root: string) {
  const res = await scanMusicDataDir(root);
  expect(res.ok).toBe(true);
  if (!res.ok) throw new Error(res.error);
  return res.data;
}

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

  it("scans global music.json with world null and global/<index> ids", async () => {
    const root = await mkDir();
    await writeMusic(root, [entry("Tavern"), entry("Boss", ID)]);
    expect(await scanMusicDataDir(root)).toEqual({
      ok: true,
      data: {
        tracks: [
          { id: "global/0", title: "Tavern", videoId: ID, world: null },
          { id: "global/1", title: "Boss", videoId: ID, world: null },
        ],
        warnings: [],
      },
    });
  });

  it("returns empty tracks and warnings when music.json is missing", async () => {
    expect(await scanMusicDataDir(await mkDir())).toEqual({
      ok: true,
      data: { tracks: [], warnings: [] },
    });
  });

  it("scans sorted worlds and skips hidden, rules, and talents dirs", async () => {
    const root = await mkDir();
    await writeMusic(root, [entry("G")]);
    await writeMusic(join(root, "zephyr"), [entry("Z")]);
    await writeMusic(join(root, "alder"), [entry("A")]);
    for (const d of [".git", "rules", "Rules", "talents", "Talents"]) {
      await writeMusic(join(root, d), [entry("Skip")]);
    }
    const res = await scanMusicDataDir(root);
    expect(res.ok && res.data.warnings).toEqual([]);
    expect(res.ok && res.data.tracks.map((t) => [t.id, t.world])).toEqual([
      ["global/0", null],
      ["alder/0", "alder"],
      ["zephyr/0", "zephyr"],
    ]);
  });

  it("warns when music.json is a directory or symlink", async () => {
    const root = await mkDir();
    const ext = join(await mkDir(), "ext.json");
    await writeFile(ext, JSON.stringify([entry("Ext")]));
    await mkdir(join(root, "music.json"));
    await mkdir(join(root, "alpha"));
    await symlink(ext, join(root, "alpha", "music.json"));
    await writeMusic(join(root, "beta"), [entry("Ok")]);
    const d = await scanOk(root);
    expect(d.tracks.map((t) => t.id)).toEqual(["beta/0"]);
    expect(d.warnings).toEqual([
      warn("global", "music.json is not a file"),
      warn("alpha", "music.json is not a file"),
    ]);
  });

  it("warns on malformed JSON without blocking other scopes", async () => {
    const root = await mkDir();
    await writeMusic(root, "{ bad");
    await writeMusic(join(root, "alpha"), [entry("Ok")]);
    const d = await scanOk(root);
    expect(d.tracks.map((t) => t.id)).toEqual(["alpha/0"]);
    expect(d.warnings).toEqual([
      warn("global", expect.stringMatching(/invalid json/i)),
    ]);
  });

  it("warns when music.json is unreadable", async () => {
    const root = await mkDir();
    await writeMusic(root, [entry("No")]);
    const file = join(root, "music.json");
    await chmod(file, 0o000);
    try {
      const d = await scanOk(root);
      expect(d.tracks).toEqual([]);
      expect(d.warnings).toEqual([
        warn("global", expect.stringMatching(/^Read error:/)),
      ]);
    } finally {
      await chmod(file, 0o600);
    }
  });

  it("warns when music.json root is not a JSON array", async () => {
    const root = await mkDir();
    await writeMusic(root, { title: "Obj" });
    await writeMusic(join(root, "alpha"), [entry("Ok")]);
    const d = await scanOk(root);
    expect(d.tracks.map((t) => t.id)).toEqual(["alpha/0"]);
    expect(d.warnings).toEqual([
      warn("global", "Expected a JSON array of tracks"),
    ]);
  });

  it("warns on invalid entries keeping valid siblings with original indices", async () => {
    const root = await mkDir();
    await writeMusic(join(root, "alpha"), [
      entry("A"),
      { title: "Bad", url: "nope" },
      entry("C"),
    ]);
    const d = await scanOk(root);
    expect(d.tracks.map((t) => [t.id, t.title])).toEqual([
      ["alpha/0", "A"],
      ["alpha/2", "C"],
    ]);
    expect(d.warnings).toEqual([
      warn("alpha", expect.stringMatching(/^Entry 1:.*url:/)),
    ]);
  });
});
