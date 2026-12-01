import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { scanRulesDir, validateTalentRuleRefs } from "./rules-scanner.ts";
import { scanDataDir } from "./scanner.ts";
import { scanTalentsDir } from "./talents-scanner.ts";

type Files = Record<string, unknown>;
const dirs: string[] = [];
async function mkDir() {
  const d = await mkdtemp(join(tmpdir(), "dm-t-"));
  dirs.push(d);
  return d;
}
afterEach(async () => {
  for (const d of dirs.splice(0)) await rm(d, { recursive: true, force: true });
});
const b = { activation: "passive", ranked: false };
const tal = (id: string, tier = 1, name = id) => {
  return { ...b, id, tier, en: { name, description: "D" } };
};
const stats = Object.fromEntries(
  "brawn,agility,intellect,cunning,willpower,presence"
    .split(",")
    .map((k) => [k, 2]),
);
const npc = (notes: string) => ({
  name: "G",
  type: "rival",
  characteristics: stats,
  soak: 3,
  woundThreshold: 10,
  defense: { melee: 0, ranged: 0 },
  notes,
});
const w = (filename: string, message: unknown, world = "talents") => [
  { world, filename, message },
];
const ids = (r: { talents: { id: string }[] }) => r.talents.map((t) => t.id);
async function mk(files: Files, sub = "talents", r?: string) {
  const root = r ?? (await mkDir());
  await mkdir(join(root, sub), { recursive: true });
  for (const [f, v] of Object.entries(files)) {
    const s = typeof v === "string" ? v : JSON.stringify(v);
    await writeFile(join(root, sub, f), s);
  }
  return root;
}
const scanT = async (f: Files) => scanTalentsDir(await mk(f));

describe("talents scanner", () => {
  it("skips rules/talents.json as reserved rule type with warning", async () => {
    const rf = { entries: [{ id: "a", name: "A", description: "D" }] };
    const d = await mk({ "talents.json": rf, "states.json": rf }, "rules");
    const r = await scanRulesDir(d);
    const m =
      'Reserved rule type "talents"; place talents in DATA_DIR/talents/';
    expect(Object.keys(r.rules)).toEqual(["states"]);
    expect(r.warnings).toEqual(w("talents.json", m, "rules"));
  });
  it("excludes talents dirs from worlds case-insensitively", async () => {
    const root = await mkDir();
    for (const d of ["alpha", "talents", "Talents"]) await mkdir(join(root, d));
    const r = await scanDataDir(root);
    expect(r.ok && r.data.worlds.map((x) => x.name)).toEqual(["alpha"]);
  });
  it("returns empty talents and warnings when talents folder is missing", async () => {
    const r = await scanTalentsDir(await mkDir());
    expect(r).toEqual({ talents: [], warnings: [], sources: new Map() });
  });
  it("scans talents from a case-insensitive Talents directory", async () => {
    const r = await scanDataDir(await mk({ "c.json": [tal("g")] }, "Talents"));
    expect(r.ok && [ids(r.data), r.data.worlds]).toEqual([["g"], []]);
  });
  it("loads multiple files sorted by tier ascending then id ascending", async () => {
    const f = { "z.json": [tal("a", 3), tal("z", 1)], "a.json": [tal("b", 1)] };
    const r = await scanT(f);
    const got = r.talents.map((t) => `${t.tier}:${t.id}`);
    expect([got, r.warnings]).toEqual([["1:b", "1:z", "3:a"], []]);
  });
  it("ignores non-json, hidden files, subdirectories, and symlinks", async () => {
    const ext = join(await mk({ "e.json": [tal("e")] }, "."), "e.json");
    const f = { "ok.json": [tal("ok")], "a.txt": "hi", ".h.json": [tal("h")] };
    const root = await mk(f);
    await mk({ "n.json": [tal("sub")] }, "talents/sub.json", root);
    await symlink(ext, join(root, "talents", "link.json"));
    const r = await scanTalentsDir(root);
    expect([ids(r), r.warnings]).toEqual([["ok"], []]);
  });
  it("warns when talents is a file or symlink instead of a directory", async () => {
    const [fRoot, lRoot] = [await mkDir(), await mkDir()];
    await writeFile(join(fRoot, "talents"), "x");
    await symlink(await mkDir(), join(lRoot, "talents"));
    const exp = w("talents", "talents is not a directory");
    expect((await scanTalentsDir(fRoot)).warnings).toEqual(exp);
    expect((await scanTalentsDir(lRoot)).warnings).toEqual(exp);
  });
  it("warns on malformed JSON without dropping valid talent files", async () => {
    const r = await scanT({ "bad.json": "{", "ok.json": [tal("ok")] });
    const m = expect.stringMatching(/invalid json/i);
    expect([ids(r), r.warnings]).toEqual([["ok"], w("bad.json", m)]);
  });
  it("warns when a talent file root is not a JSON array", async () => {
    const r = await scanT({ "obj.json": {}, "ok.json": [tal("ok")] });
    const m = "Expected a JSON array of talents";
    expect([ids(r), r.warnings]).toEqual([["ok"], w("obj.json", m)]);
  });
  it("warns with entry index on schema errors keeping valid siblings", async () => {
    const r = await scanT({ "m.json": [tal("a"), tal("b", 9), tal("c")] });
    const m = expect.stringMatching(/1.*tier:/);
    expect([ids(r), r.warnings]).toEqual([["a", "c"], w("m.json", m)]);
  });
  it("keeps first entry and warns on duplicate ids within and across files", async () => {
    const a = [tal("g", 1, "1"), tal("G", 2, "2")];
    const r = await scanT({ "a.json": a, "b.json": [tal("G", 3, "3")] });
    const m = 'Duplicate talent id "g"';
    expect(r.talents.map((t) => `${t.id}:${t.en?.name}`)).toEqual(["g:1"]);
    expect(r.warnings).toEqual([...w("a.json", m), ...w("b.json", m)]);
  });
  it("tags official talents with isCustom: false when talents/custom is missing", async () => {
    const r = await scanT({ "core.json": [tal("grit")] });
    expect([r.talents, r.warnings]).toEqual([
      [{ ...tal("grit"), isCustom: false }],
      [],
    ]);
  });
  it("loads custom talents with isCustom: true merged and sorted with official", async () => {
    const root = await mk({ "core.json": [tal("off", 2)] });
    await mk({ "hb.json": [tal("hb", 1)] }, "talents/custom", root);
    const r = await scanTalentsDir(root);
    const got = r.talents.map((t) => `${t.tier}:${t.id}:${t.isCustom}`);
    expect([got, r.warnings]).toEqual([["1:hb:true", "2:off:false"], []]);
  });
  it("ignores other subfolders and non-json, hidden, symlinks, subdirs in custom", async () => {
    const ext = join(await mk({ "e.json": [tal("e")] }, "."), "e.json");
    const root = await mk({ "o.json": [tal("other")] }, "talents/other");
    const f = { "ok.json": [tal("ok")], "a.txt": "hi", ".h.json": [tal("h")] };
    await mk(f, "talents/custom", root);
    await mk({ "n.json": [tal("sub")] }, "talents/custom/sub.json", root);
    await symlink(ext, join(root, "talents", "custom", "link.json"));
    const r = await scanTalentsDir(root);
    expect([ids(r), r.warnings]).toEqual([["ok"], []]);
  });
  it("matches the custom subfolder case-insensitively", async () => {
    const root = await mk({ "hb.json": [tal("hb")] }, "talents/Custom");
    const r = await scanTalentsDir(root);
    expect(r.talents).toEqual([{ ...tal("hb"), isCustom: true }]);
  });
  it("warns when talents/custom is a file or symlink instead of a directory", async () => {
    const [fRoot, lRoot] = [await mk({}), await mk({})];
    await writeFile(join(fRoot, "talents", "custom"), "x");
    await symlink(await mkDir(), join(lRoot, "talents", "custom"));
    const exp = w("custom", "talents/custom is not a directory");
    expect((await scanTalentsDir(fRoot)).warnings).toEqual(exp);
    expect((await scanTalentsDir(lRoot)).warnings).toEqual(exp);
  });
  it("keeps official or first custom id on duplicates and warns on custom/<file>", async () => {
    const root = await mk({ "core.json": [tal("g", 1, "Off")] });
    const c = {
      "a.json": [tal("G", 2, "DupOff"), tal("hb", 1, "HB1")],
      "b.json": [tal("HB", 2, "HB2")],
    };
    await mk(c, "talents/custom", root);
    const r = await scanTalentsDir(root);
    const got = r.talents.map((t) => `${t.id}:${t.en?.name}:${t.isCustom}`);
    expect(got).toEqual(["g:Off:false", "hb:HB1:true"]);
    expect(r.warnings).toEqual([
      ...w("custom/a.json", 'Duplicate talent id "g"'),
      ...w("custom/b.json", 'Duplicate talent id "hb"'),
    ]);
  });
  it("warns on malformed custom files and bad entries keeping valid talents", async () => {
    const c = {
      "bad.json": "{",
      "mix.json": [tal("ok"), tal("nope", 9)],
      "obj.json": {},
    };
    const r = await scanTalentsDir(await mk(c, "talents/custom"));
    expect(r.talents).toEqual([{ ...tal("ok"), isCustom: true }]);
    expect(r.warnings).toEqual([
      ...w("custom/bad.json", expect.stringMatching(/invalid json/i)),
      ...w("custom/mix.json", expect.stringMatching(/1.*tier:/)),
      ...w("custom/obj.json", "Expected a JSON array of talents"),
    ]);
  });
  it("returns sources map of talent ids to official and custom filenames", async () => {
    const root = await mk({ "core.json": [tal("Grit")] });
    await mk({ "hb.json": [tal("HB")] }, "talents/custom", root);
    const r = await scanTalentsDir(root);
    expect(r.sources).toEqual(
      new Map([
        ["grit", "core.json"],
        ["hb", "custom/hb.json"],
      ]),
    );
  });
  it("produces zero warnings for valid official and custom talent refs in NPCs", async () => {
    const root = await mk({ "core.json": [tal("grit")] });
    await mk({ "hb.json": [tal("iron-will")] }, "talents/custom", root);
    const notes = "Uses [[talents:grit]] and [[TALENTS:Iron-Will|Iron Will 2]]";
    await mk({ "g.json": npc(notes) }, "alpha/npcs", root);
    const r = await scanDataDir(root);
    expect(r.ok && r.data.warnings).toEqual([]);
  });
  it("warns Unknown talent for unresolved [[talents:missing]] in NPC", async () => {
    const root = await mk(
      { "g.json": npc("Has [[talents:missing]]") },
      "alpha/npcs",
    );
    const r = await scanDataDir(root);
    const exp = w("g.json", 'Unknown talent "talents:missing"', "alpha");
    expect(r.ok && [r.data.npcs.length, r.data.warnings]).toEqual([1, exp]);
  });
  it("validates talent descriptions and deduplicates missing refs per talent", () => {
    const t = {
      ...tal("grit"),
      isCustom: false,
      fr: { name: "N", description: "[[bogus:x]] [[states:bad]]" },
      en: { name: "N", description: "[[STATES:Bad|Bad]]" },
    };
    const rules = { states: { type: "states", label: "States", entries: [] } };
    expect(validateTalentRuleRefs([t], rules)).toEqual([
      ...w("talents", 'Talent "grit": Unknown rule type "bogus" in "bogus:x"'),
      ...w("talents", 'Talent "grit": Unknown rule "states:bad"'),
    ]);
  });
  it("warns on unresolved rule and talent refs in official and custom talents", async () => {
    const td = (id: string, fr: string, en: string) => ({
      ...b,
      id,
      tier: 1,
      fr: { name: id, description: fr },
      en: { name: id, description: en },
    });
    const rf = { entries: [{ id: "staggered", name: "S", description: "D" }] };
    const root = await mk({ "states.json": rf }, "rules");
    await mk(
      { "core.json": [td("grit", "[[bogus:x]]", "[[states:bad]]")] },
      "talents",
      root,
    );
    await mk(
      { "hb.json": [td("hb", "[[talents:nope]]", "D")] },
      "talents/custom",
      root,
    );
    const r = await scanDataDir(root);
    expect(r.ok && [ids(r.data), r.data.warnings]).toEqual([
      ["grit", "hb"],
      [
        ...w(
          "core.json",
          'Talent "grit": Unknown rule type "bogus" in "bogus:x"',
        ),
        ...w("core.json", 'Talent "grit": Unknown rule "states:bad"'),
        ...w("custom/hb.json", 'Talent "hb": Unknown talent "talents:nope"'),
      ],
    ]);
  });
  it("produces zero warnings for valid rule and talent refs in talent descriptions", async () => {
    const rf = (id: string) => ({
      entries: [{ id, name: id, description: "D" }],
    });
    const root = await mk(
      { "states.json": rf("prone"), "qualities.json": rf("pierce") },
      "rules",
    );
    const off = {
      ...b,
      id: "grit",
      tier: 1,
      fr: { name: "G", description: "[[states:prone]]" },
      en: { name: "G", description: "[[talents:hb|HB]]" },
    };
    const cus = {
      ...b,
      id: "hb",
      tier: 1,
      fr: { name: "H", description: "[[qualities:pierce]]" },
      en: { name: "H", description: "[[TALENTS:Grit]]" },
    };
    await mk({ "core.json": [off] }, "talents", root);
    await mk({ "hb.json": [cus] }, "talents/custom", root);
    const r = await scanDataDir(root);
    expect(r.ok && r.data.warnings).toEqual([]);
  });
});
