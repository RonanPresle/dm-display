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

const stats = Object.fromEntries(
  "brawn,agility,intellect,cunning,willpower,presence"
    .split(",")
    .map((k) => [k, 2]),
);
const npc = (name: string, woundThreshold = 10) => ({
  name,
  type: "rival",
  characteristics: stats,
  soak: 3,
  woundThreshold,
  defense: { melee: 1, ranged: 0 },
});
async function writeNpc(root: string, world: string, file: string, v: unknown) {
  const dir = join(root, world, "npcs");
  await mkdir(dir, { recursive: true });
  await writeFile(
    join(dir, file),
    typeof v === "string" ? v : JSON.stringify(v),
  );
}
const ruleEntry = (id: string, name = id) => ({ id, name, description: "D" });
async function writeRule(root: string, file: string, v: unknown, dir = "rules") {
  const full = join(root, dir);
  await mkdir(full, { recursive: true });
  await writeFile(join(full, file), typeof v === "string" ? v : JSON.stringify(v));
}
async function scanOk(root: string) {
  const res = await scanDataDir(root);
  expect(res.ok).toBe(true);
  if (!res.ok) throw new Error(res.error);
  return res.data;
}
const warn = (world: string, filename: string, message: unknown) => [
  { world, filename, message },
];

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
        rules: {},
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
        rules: {},
        warnings: [],
      },
    });
  });

  it("loads valid NPCs across worlds sorted with derived metadata", async () => {
    const root = await makeTempDir();
    await writeNpc(root, "beta", "bravo.json", npc("Bravo"));
    await writeNpc(root, "alpha", "zeta.json", npc("Zeta"));
    await writeNpc(root, "alpha", "aria.json", npc("Aria"));
    const data = await scanOk(root);
    expect(data.warnings).toEqual([]);
    expect(data.npcs.map((n) => [n.id, n.world, n.filename, n.name])).toEqual([
      ["alpha/aria", "alpha", "aria.json", "Aria"],
      ["alpha/zeta", "alpha", "zeta.json", "Zeta"],
      ["beta/bravo", "beta", "bravo.json", "Bravo"],
    ]);
    expect(data.npcs[0]?.skills).toEqual([]);
  });

  it("ignores non-json, hidden files, dirs, and symlinks in npcs", async () => {
    const root = await makeTempDir();
    const ext = join(await makeTempDir(), "ext.json");
    await writeFile(ext, JSON.stringify(npc("External")));
    await writeNpc(root, "alpha", "guard.json", npc("Guard"));
    await writeNpc(root, "alpha", "notes.txt", "hello");
    await writeNpc(root, "alpha", ".hidden.json", npc("Hidden"));
    await mkdir(join(root, "alpha", "npcs", "sub.json"));
    await symlink(ext, join(root, "alpha", "npcs", "link.json"));
    const data = await scanOk(root);
    expect(data.npcs.map((n) => n.id)).toEqual(["alpha/guard"]);
    expect(data.warnings).toEqual([]);
  });

  it("warns on malformed JSON syntax while loading valid NPCs", async () => {
    const root = await makeTempDir();
    await writeNpc(root, "alpha", "broken.json", "{ bad json");
    await writeNpc(root, "alpha", "guard.json", npc("Guard"));
    const data = await scanOk(root);
    expect(data.npcs.map((n) => n.id)).toEqual(["alpha/guard"]);
    const msg = expect.stringMatching(/invalid json/i);
    expect(data.warnings).toEqual(warn("alpha", "broken.json", msg));
  });

  it("warns with field path on schema errors while loading valid NPCs", async () => {
    const root = await makeTempDir();
    await writeNpc(root, "alpha", "bad.json", npc("Bad", 0));
    await writeNpc(root, "alpha", "good.json", npc("Good"));
    const data = await scanOk(root);
    expect(data.npcs.map((n) => n.id)).toEqual(["alpha/good"]);
    const msg = expect.stringContaining("woundThreshold:");
    expect(data.warnings).toEqual(warn("alpha", "bad.json", msg));
  });

  it("warns on non-directory npcs and ignores missing npcs dir", async () => {
    const root = await makeTempDir();
    await mkdir(join(root, "alpha"));
    await writeFile(join(root, "alpha", "npcs"), "not a dir");
    await writeNpc(root, "beta", "guard.json", npc("Guard"));
    await mkdir(join(root, "gamma"));
    const data = await scanOk(root);
    expect(data.npcs.map((n) => n.id)).toEqual(["beta/guard"]);
    const msg = expect.stringContaining("not a directory");
    expect(data.warnings).toEqual(warn("alpha", "npcs", msg));
  });

  it("picks up external edits, additions, and fixes on re-scan", async () => {
    const root = await makeTempDir();
    await writeNpc(root, "alpha", "guard.json", npc("Guard"));
    await writeNpc(root, "alpha", "broken.json", "{");
    const first = await scanOk(root);
    expect(first.npcs[0]?.woundThreshold).toBe(10);
    expect(first.warnings).toHaveLength(1);
    await writeNpc(root, "alpha", "guard.json", npc("Guard", 14));
    await writeNpc(root, "alpha", "broken.json", npc("Fixed"));
    await writeNpc(root, "alpha", "scout.json", npc("Scout"));
    const second = await scanOk(root);
    expect(second.warnings).toEqual([]);
    expect(second.npcs.map((n) => [n.id, n.woundThreshold])).toEqual([
      ["alpha/broken", 10],
      ["alpha/guard", 14],
      ["alpha/scout", 10],
    ]);
  });

  it("excludes rules directories from discovered worlds case-insensitively", async () => {
    const root = await makeTempDir();
    await mkdir(join(root, "alpha"));
    await mkdir(join(root, "rules"));
    await mkdir(join(root, "Rules"));
    const data = await scanOk(root);
    expect(data.worlds).toEqual([{ name: "alpha", hasScenario: false }]);
  });

  it("defaults rule category label from type when omitted", async () => {
    const root = await makeTempDir();
    const e = ruleEntry("accurate", "Précis");
    await writeRule(root, "item-qualities.json", { entries: [e] });
    const data = await scanOk(root);
    expect(data.rules).toEqual({
      "item-qualities": { type: "item-qualities", label: "Item Qualities", entries: [e] },
    });
    expect(data.warnings).toEqual([]);
  });

  it("ignores non-json, hidden files, dirs, and symlinks in rules", async () => {
    const root = await makeTempDir();
    const ext = join(await makeTempDir(), "ext.json");
    await writeFile(ext, JSON.stringify({ entries: [ruleEntry("x")] }));
    await writeRule(root, "states.json", { entries: [ruleEntry("stunned")] });
    await writeRule(root, "readme.txt", "hello");
    await writeRule(root, ".hidden.json", { entries: [ruleEntry("h")] });
    await mkdir(join(root, "rules", "sub.json"));
    await symlink(ext, join(root, "rules", "link.json"));
    const data = await scanOk(root);
    expect(Object.keys(data.rules)).toEqual(["states"]);
    expect(data.warnings).toEqual([]);
  });

  it("warns when rules is a file or symlink instead of a directory", async () => {
    const fileRoot = await makeTempDir();
    await writeFile(join(fileRoot, "rules"), "not a dir");
    const linkRoot = await makeTempDir();
    const target = await makeTempDir();
    await symlink(target, join(linkRoot, "rules"));
    const expected = warn("rules", "rules", "rules is not a directory");
    expect((await scanOk(fileRoot)).warnings).toEqual(expected);
    expect((await scanOk(linkRoot)).warnings).toEqual(expected);
  });

  it("warns on malformed rule JSON without dropping valid rules", async () => {
    const root = await makeTempDir();
    await writeRule(root, "broken.json", "{ bad");
    await writeRule(root, "states.json", { entries: [ruleEntry("stunned")] });
    const data = await scanOk(root);
    expect(Object.keys(data.rules)).toEqual(["states"]);
    expect(data.warnings).toEqual(
      warn("rules", "broken.json", expect.stringMatching(/invalid json/i)),
    );
  });

  it("warns on rule schema violations and duplicate entry IDs", async () => {
    const root = await makeTempDir();
    await writeRule(root, "bad.json", { entries: [{ id: "a", name: "" }] });
    await writeRule(root, "dup.json", {
      entries: [ruleEntry("stunned"), ruleEntry("stunned")],
    });
    await writeRule(root, "ok.json", { entries: [ruleEntry("ok")] });
    const data = await scanOk(root);
    expect(Object.keys(data.rules)).toEqual(["ok"]);
    expect(data.warnings).toEqual([
      { world: "rules", filename: "bad.json", message: expect.stringContaining("entries.0.") },
      { world: "rules", filename: "dup.json", message: expect.stringContaining("Duplicate rule id") },
    ]);
  });

  it("warns on invalid rule filename stem and skips it", async () => {
    const root = await makeTempDir();
    await writeRule(root, "bad name.json", { entries: [ruleEntry("a")] });
    await writeRule(root, "states.json", { entries: [ruleEntry("b")] });
    const data = await scanOk(root);
    expect(Object.keys(data.rules)).toEqual(["states"]);
    expect(data.warnings).toEqual(
      warn("rules", "bad name.json", expect.stringContaining("lowercase slug")),
    );
  });

  it("keeps first file and warns on case-colliding rule filenames", async () => {
    const root = await makeTempDir();
    await writeRule(root, "States.json", { entries: [ruleEntry("first")] });
    await writeRule(root, "states.json", { entries: [ruleEntry("second")] });
    const data = await scanOk(root);
    expect(data.rules.states?.entries.map((e) => e.id)).toEqual(["first"]);
    expect(data.warnings).toEqual(
      warn("rules", "states.json", expect.stringContaining("Duplicate rule type")),
    );
  });

  it("scans rules from a case-insensitive Rules directory", async () => {
    const root = await makeTempDir();
    await writeRule(root, "states.json", { entries: [ruleEntry("stunned")] }, "Rules");
    const data = await scanOk(root);
    expect(Object.keys(data.rules)).toEqual(["states"]);
    expect(data.worlds).toEqual([]);
  });
});
