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

const validNpc = (name: string, overrides: Record<string, unknown> = {}) => ({
  name,
  type: "rival",
  characteristics: {
    brawn: 2,
    agility: 3,
    intellect: 2,
    cunning: 2,
    willpower: 2,
    presence: 2,
  },
  soak: 3,
  woundThreshold: 10,
  defense: { melee: 1, ranged: 0 },
  ...overrides,
});

async function writeNpcFile(
  root: string,
  world: string,
  filename: string,
  content: unknown,
): Promise<void> {
  const dir = join(root, world, "npcs");
  await mkdir(dir, { recursive: true });
  const raw = typeof content === "string" ? content : JSON.stringify(content);
  await writeFile(join(dir, filename), raw);
}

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

  it("loads valid NPC JSON files across worlds sorted with derived id, world, and filename", async () => {
    const root = await makeTempDir();
    await writeNpcFile(root, "beta", "bravo.json", validNpc("Bravo"));
    await writeNpcFile(root, "alpha", "zeta.json", validNpc("Zeta"));
    await writeNpcFile(root, "alpha", "aria.json", validNpc("Aria"));

    const res = await scanDataDir(root);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.warnings).toEqual([]);
    expect(
      res.data.npcs.map(({ id, world, filename, name }) => ({
        id,
        world,
        filename,
        name,
      })),
    ).toEqual([
      { id: "alpha/aria", world: "alpha", filename: "aria.json", name: "Aria" },
      { id: "alpha/zeta", world: "alpha", filename: "zeta.json", name: "Zeta" },
      {
        id: "beta/bravo",
        world: "beta",
        filename: "bravo.json",
        name: "Bravo",
      },
    ]);
    expect(res.data.npcs[0]?.skills).toEqual([]);
  });

  it("ignores non-json, hidden files, directories, and symlinks in npcs", async () => {
    const root = await makeTempDir();
    const outside = join(await makeTempDir(), "ext.json");
    await writeFile(outside, JSON.stringify(validNpc("External")));
    await writeNpcFile(root, "alpha", "guard.json", validNpc("Guard"));
    await writeNpcFile(root, "alpha", "notes.txt", "hello");
    await writeNpcFile(root, "alpha", ".hidden.json", validNpc("Hidden"));
    await mkdir(join(root, "alpha", "npcs", "sub.json"));
    await symlink(outside, join(root, "alpha", "npcs", "link.json"));

    const res = await scanDataDir(root);
    expect(res.ok && res.data.npcs.map((n) => n.id)).toEqual(["alpha/guard"]);
    expect(res.ok && res.data.warnings).toEqual([]);
  });

  it("warns on malformed JSON syntax while loading valid NPCs", async () => {
    const root = await makeTempDir();
    await writeNpcFile(root, "alpha", "broken.json", "{ bad json");
    await writeNpcFile(root, "alpha", "guard.json", validNpc("Guard"));

    const res = await scanDataDir(root);
    expect(res.ok && res.data.npcs.map((n) => n.id)).toEqual(["alpha/guard"]);
    expect(res.ok && res.data.warnings).toEqual([
      {
        world: "alpha",
        filename: "broken.json",
        message: expect.stringMatching(/invalid json/i),
      },
    ]);
  });

  it("warns with field path on schema validation failure while loading valid NPCs", async () => {
    const root = await makeTempDir();
    await writeNpcFile(
      root,
      "alpha",
      "bad.json",
      validNpc("Bad", { woundThreshold: 0 }),
    );
    await writeNpcFile(root, "alpha", "good.json", validNpc("Good"));

    const res = await scanDataDir(root);
    expect(res.ok && res.data.npcs.map((n) => n.id)).toEqual(["alpha/good"]);
    expect(res.ok && res.data.warnings).toEqual([
      {
        world: "alpha",
        filename: "bad.json",
        message: expect.stringContaining("woundThreshold:"),
      },
    ]);
  });

  it("warns on non-directory npcs and ignores missing npcs directory", async () => {
    const root = await makeTempDir();
    await mkdir(join(root, "alpha"));
    await writeFile(join(root, "alpha", "npcs"), "not a dir");
    await writeNpcFile(root, "beta", "guard.json", validNpc("Guard"));
    await mkdir(join(root, "gamma"));

    const res = await scanDataDir(root);
    expect(res.ok && res.data.npcs.map((n) => n.id)).toEqual(["beta/guard"]);
    expect(res.ok && res.data.warnings).toEqual([
      {
        world: "alpha",
        filename: "npcs",
        message: expect.stringContaining("not a directory"),
      },
    ]);
  });

  it("picks up external edits, additions, and fixes on re-scan", async () => {
    const root = await makeTempDir();
    await writeNpcFile(root, "alpha", "guard.json", validNpc("Guard"));
    await writeNpcFile(root, "alpha", "broken.json", "{");
    const first = await scanDataDir(root);
    expect(first.ok && first.data.npcs[0]?.woundThreshold).toBe(10);
    expect(first.ok && first.data.warnings).toHaveLength(1);

    await writeNpcFile(
      root,
      "alpha",
      "guard.json",
      validNpc("Guard", { woundThreshold: 14 }),
    );
    await writeNpcFile(root, "alpha", "broken.json", validNpc("Fixed"));
    await writeNpcFile(root, "alpha", "scout.json", validNpc("Scout"));

    const second = await scanDataDir(root);
    expect(second.ok && second.data.warnings).toEqual([]);
    expect(
      second.ok && second.data.npcs.map((n) => [n.id, n.woundThreshold]),
    ).toEqual([
      ["alpha/broken", 10],
      ["alpha/guard", 14],
      ["alpha/scout", 10],
    ]);
  });
});
