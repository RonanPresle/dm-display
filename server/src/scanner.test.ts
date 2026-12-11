import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { scanRulesDir } from "./rules-scanner.ts";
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
  const dir = join(root, "worlds", world, "npcs");
  await mkdir(dir, { recursive: true });
  await writeFile(
    join(dir, file),
    typeof v === "string" ? v : JSON.stringify(v),
  );
}
const rEntry = (id: string, name = id) => ({ id, name, description: "D" });
const rf = (...ids: string[]) => ({ entries: ids.map((i) => rEntry(i)) });
const any = expect.any(String);
const rWarn = (f: string, code: string, params: object = {}) =>
  warn(`common/rules/${f}`, code, params);
async function mkRules(files: Record<string, unknown>, dir = "common/rules") {
  const root = await makeTempDir();
  await mkdir(join(root, dir), { recursive: true });
  for (const [f, v] of Object.entries(files))
    await writeFile(
      join(root, dir, f),
      typeof v === "string" ? v : JSON.stringify(v),
    );
  return root;
}
const scanRules = async (
  files: Record<string, unknown>,
  dir = "common/rules",
) => scanOk(await mkRules(files, dir));
async function scanOk(root: string) {
  const res = await scanDataDir(root);
  expect(res.ok).toBe(true);
  if (!res.ok) throw new Error(res.error);
  return res.data;
}
const warn = (path: string, code: string, params: object = {}) => [
  { path, code, params },
];
const guardRef = (code: string, ref: string) =>
  warn("worlds/alpha/npcs/guard.json", code, { ref });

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

  it("reads Worlds only under worlds/, whatever their names", async () => {
    const root = await makeTempDir();
    await writeNpc(root, "rules", "guard.json", npc("Guard"));
    await mkdir(join(root, "stray", "npcs"), { recursive: true });
    await writeFile(join(root, "stray", "npcs", "x.json"), "{");
    const d = await scanOk(root);
    expect([d.worlds, d.npcs.map((n) => n.id), d.warnings]).toEqual([
      [{ name: "rules", hasScenario: false }],
      ["rules/guard"],
      [],
    ]);
  });

  it("warns when worlds is not a directory", async () => {
    const root = await makeTempDir();
    await writeFile(join(root, "worlds"), "not a dir");
    const d = await scanOk(root);
    expect([d.worlds, d.warnings]).toEqual([
      [],
      warn("worlds", "notADirectory"),
    ]);
  });

  it("discovers sorted world directories and ignores files and hidden entries", async () => {
    const root = await makeTempDir();
    await mkdir(join(root, "worlds", "zephyr"), { recursive: true });
    await mkdir(join(root, "worlds", "alder"));
    await mkdir(join(root, "worlds", ".hidden"));
    await writeFile(join(root, "worlds", "readme.txt"), "top-level file");
    await writeFile(join(root, "worlds", ".DS_Store"), "");

    expect(await scanDataDir(root)).toEqual({
      ok: true,
      data: {
        worlds: [
          { name: "alder", hasScenario: false },
          { name: "zephyr", hasScenario: false },
        ],
        npcs: [],
        rules: {},
        talents: [],
        warnings: [],
      },
    });
  });

  it("records hasScenario true only when scenario.md is a regular file", async () => {
    const root = await makeTempDir();
    const outside = join(await makeTempDir(), "secret.md");
    await writeFile(outside, "# Secret");
    await mkdir(join(root, "worlds", "alpha"), { recursive: true });
    await writeFile(join(root, "worlds", "alpha", "scenario.md"), "# Intro");
    await mkdir(join(root, "worlds", "beta"));
    await mkdir(join(root, "worlds", "gamma", "scenario.md"), {
      recursive: true,
    });
    await mkdir(join(root, "worlds", "delta"));
    await symlink(outside, join(root, "worlds", "delta", "scenario.md"));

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
        talents: [],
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
    await mkdir(join(root, "worlds", "alpha", "npcs", "sub.json"));
    await symlink(ext, join(root, "worlds", "alpha", "npcs", "link.json"));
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
    const params = { detail: any };
    expect(data.warnings).toEqual(
      warn("worlds/alpha/npcs/broken.json", "invalidJson", params),
    );
  });

  it("warns with field path on schema errors while loading valid NPCs", async () => {
    const root = await makeTempDir();
    await writeNpc(root, "alpha", "bad.json", npc("Bad", 0));
    await writeNpc(root, "alpha", "good.json", npc("Good"));
    const data = await scanOk(root);
    expect(data.npcs.map((n) => n.id)).toEqual(["alpha/good"]);
    expect(data.warnings).toEqual(
      warn("worlds/alpha/npcs/bad.json", "tooSmall", {
        field: "woundThreshold",
      }),
    );
  });

  it("warns on non-directory npcs and ignores missing npcs dir", async () => {
    const root = await makeTempDir();
    await mkdir(join(root, "worlds", "alpha"), { recursive: true });
    await writeFile(join(root, "worlds", "alpha", "npcs"), "not a dir");
    await writeNpc(root, "beta", "guard.json", npc("Guard"));
    await mkdir(join(root, "worlds", "gamma"));
    const data = await scanOk(root);
    expect(data.npcs.map((n) => n.id)).toEqual(["beta/guard"]);
    expect(data.warnings).toEqual(warn("worlds/alpha/npcs", "notADirectory"));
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

  it("defaults rule category label from type when omitted", async () => {
    const [type, e] = ["item-qualities", rEntry("accurate", "Précis")];
    const d = await scanRules({ [`${type}.json`]: { entries: [e] } });
    const cat = { type, label: "Item Qualities", entries: [e] };
    expect([d.rules, d.warnings]).toEqual([{ [type]: cat }, []]);
  });

  it("ignores non-json, hidden files, dirs, and symlinks in rules", async () => {
    const ext = join(await makeTempDir(), "ext.json");
    await writeFile(ext, JSON.stringify(rf("x")));
    const f = { "states.json": rf("a"), "a.txt": "hi", ".h.json": rf("h") };
    const root = await mkRules(f);
    await mkdir(join(root, "common", "rules", "sub.json"));
    await symlink(ext, join(root, "common", "rules", "link.json"));
    const d = await scanOk(root);
    expect([Object.keys(d.rules), d.warnings]).toEqual([["states"], []]);
  });

  it("warns when rules is a file or symlink instead of a directory", async () => {
    const [fileRoot, linkRoot] = [await makeTempDir(), await makeTempDir()];
    await mkdir(join(fileRoot, "common"));
    await mkdir(join(linkRoot, "common"));
    await writeFile(join(fileRoot, "common", "rules"), "not a dir");
    await symlink(await makeTempDir(), join(linkRoot, "common", "rules"));
    const expected = warn("common/rules", "notADirectory");
    expect((await scanOk(fileRoot)).warnings).toEqual(expected);
    expect((await scanOk(linkRoot)).warnings).toEqual(expected);
  });

  it("warns on malformed rule JSON without dropping valid rules", async () => {
    const d = await scanRules({ "broken.json": "{", "s.json": rf("a") });
    expect(Object.keys(d.rules)).toEqual(["s"]);
    expect(d.warnings).toEqual(
      rWarn("broken.json", "invalidJson", { detail: any }),
    );
  });

  it("warns on rule schema violations and duplicate entry IDs", async () => {
    const bad = { entries: [{ id: "a", name: "" }] };
    const f = { "bad.json": bad, "dup.json": rf("a", "a"), "ok.json": rf("a") };
    const d = await scanRules(f);
    expect(Object.keys(d.rules)).toEqual(["ok"]);
    expect(d.warnings).toEqual([
      ...rWarn("bad.json", "tooSmall", { field: "entries.0.name" }),
      ...rWarn("bad.json", "invalidType", { field: "entries.0.description" }),
      ...rWarn("dup.json", "duplicateRuleId", {
        field: "entries.1.id",
        id: "a",
      }),
    ]);
  });

  it("warns on invalid rule filename stem and skips it", async () => {
    const d = await scanRules({ "bad name.json": rf("a"), "s.json": rf("b") });
    expect(Object.keys(d.rules)).toEqual(["s"]);
    expect(d.warnings).toEqual(
      rWarn("bad name.json", "invalidRuleType", { type: "bad name" }),
    );
  });

  it("keeps first file and warns on case-colliding rule filenames", async () => {
    const f = { "States.json": rf("1"), "states.json": rf("2") };
    const d = await scanRules(f);
    expect(d.rules.states?.entries.map((e) => e.id)).toEqual(["1"]);
    expect(d.warnings).toEqual(
      rWarn("states.json", "duplicateRuleType", { type: "states" }),
    );
  });

  it("returns empty rules and warnings when rules folder is missing", async () => {
    const empty = { rules: {}, warnings: [] };
    expect(await scanRulesDir(await makeTempDir())).toEqual(empty);
  });

  it("warns on unknown rule type when rules folder is missing without dropping NPC", async () => {
    const root = await makeTempDir();
    await writeNpc(root, "alpha", "guard.json", {
      ...npc("Guard"),
      notes: "Applies [[states:staggered]]",
    });
    const d = await scanOk(root);
    expect(d.npcs.map((n) => n.id)).toEqual(["alpha/guard"]);
    expect(d.warnings).toEqual(guardRef("unknownRuleType", "states:staggered"));
  });

  it("produces zero warnings for valid NPC rule references across fields", async () => {
    const root = await mkRules({
      "states.json": rf("staggered", "prone"),
      "qualities.json": rf("pierce", "accurate"),
    });
    await writeNpc(root, "alpha", "guard.json", {
      ...npc("Guard"),
      talents: [
        {
          name: "[[states:prone]]",
          description: "Inflicts [[STATES:STAGGERED]]",
        },
      ],
      abilities: [
        {
          name: "[[qualities:accurate]]",
          description: "Uses [[states:prone|Prone]]",
        },
      ],
      weapons: [
        {
          name: "Blade",
          skill: "Melee",
          damage: 5,
          range: "Engaged",
          qualities: ["[[Qualities:Pierce|Pierce 2]]"],
        },
      ],
      equipment: ["Shield ([[qualities:accurate]])"],
      notes: "Applies [[STATES:STAGGERED]]",
    });
    const d = await scanOk(root);
    expect(d.npcs.map((n) => n.id)).toEqual(["alpha/guard"]);
    expect(d.warnings).toEqual([]);
  });

  it("warns on unknown rule type without dropping the NPC", async () => {
    const root = await mkRules({ "states.json": rf("staggered") });
    await writeNpc(root, "alpha", "guard.json", {
      ...npc("Guard"),
      notes: "Triggers [[bogus:foo]]",
    });
    const d = await scanOk(root);
    expect(d.npcs.map((n) => n.id)).toEqual(["alpha/guard"]);
    expect(d.warnings).toEqual(guardRef("unknownRuleType", "bogus:foo"));
  });

  it("warns on unknown rule ID within a known type without dropping the NPC", async () => {
    const root = await mkRules({ "states.json": rf("staggered") });
    await writeNpc(root, "alpha", "guard.json", {
      ...npc("Guard"),
      notes: "Triggers [[states:missing]]",
    });
    const d = await scanOk(root);
    expect(d.npcs.map((n) => n.id)).toEqual(["alpha/guard"]);
    expect(d.warnings).toEqual(guardRef("unknownRule", "states:missing"));
  });

  it("warns on broken refs across NPC fields and deduplicates repeats per NPC", async () => {
    const root = await mkRules({ "states.json": rf("staggered") });
    await writeNpc(root, "alpha", "guard.json", {
      ...npc("Guard"),
      talents: [{ name: "[[states:bad1]]", description: "[[states:missing]]" }],
      abilities: [{ name: "A", description: "[[bogus:x]]" }],
      weapons: [
        {
          name: "Blade",
          skill: "Melee",
          damage: 4,
          range: "Engaged",
          qualities: ["[[qualities:pierce]]"],
        },
      ],
      equipment: ["[[states:bad2]]"],
      notes: "Repeats [[STATES:Missing|Missing]]",
    });
    const d = await scanOk(root);
    expect(d.npcs.map((n) => n.id)).toEqual(["alpha/guard"]);
    expect(d.warnings).toEqual([
      ...guardRef("unknownRule", "states:bad1"),
      ...guardRef("unknownRule", "states:missing"),
      ...guardRef("unknownRuleType", "bogus:x"),
      ...guardRef("unknownRuleType", "qualities:pierce"),
      ...guardRef("unknownRule", "states:bad2"),
    ]);
  });

  it("produces zero warnings for valid official and custom talent refs in NPCs", async () => {
    const en = { name: "T", description: "D" };
    const b = { tier: 1, activation: "passive", ranked: false, en };
    const t = (id: string) => ({ ...b, id });
    const root = await mkRules({ "core.json": [t("grit")] }, "common/talents");
    await mkdir(join(root, "common/talents/custom"), { recursive: true });
    const hb = JSON.stringify([t("iron-will")]);
    await writeFile(join(root, "common/talents/custom/hb.json"), hb);
    const notes = "[[talents:grit]] [[TALENTS:Iron-Will|Iron Will 2]]";
    await writeNpc(root, "alpha", "g.json", { ...npc("Guard"), notes });
    expect((await scanOk(root)).warnings).toEqual([]);
  });

  it("warns Unknown talent for unresolved [[talents:missing]] in NPC", async () => {
    const root = await makeTempDir();
    const notes = "[[talents:missing]]";
    await writeNpc(root, "alpha", "g.json", { ...npc("Guard"), notes });
    const d = await scanOk(root);
    const exp = warn("worlds/alpha/npcs/g.json", "unknownTalent", {
      ref: "talents:missing",
    });
    expect([d.npcs.map((n) => n.id), d.warnings]).toEqual([["alpha/g"], exp]);
  });
});
