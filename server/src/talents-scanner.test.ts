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
const b = { activation: "passive" as const, ranked: false };
const tal = (id: string, tier = 1, name = id) => {
  return { ...b, id, tier, en: { name, description: "D" } };
};
const td = (id: string, fr: string, en: string) => ({
  ...tal(id),
  fr: { name: id, description: fr },
  en: { name: id, description: en },
});
const rf = (id: string) => ({ entries: [{ id, name: id, description: "D" }] });
const w = (path: string, code: string, params: object = {}) => [
  { path, code, params },
];
const detail = { detail: expect.any(String) };
const dupId = (path: string, id: string) =>
  w(path, "duplicateTalentId", { id });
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
    expect(Object.keys(r.rules)).toEqual(["states"]);
    expect(r.warnings).toEqual(
      w("rules/talents.json", "reservedRuleType", { type: "talents" }),
    );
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
    const exp = w("talents", "notADirectory");
    expect((await scanTalentsDir(fRoot)).warnings).toEqual(exp);
    expect((await scanTalentsDir(lRoot)).warnings).toEqual(exp);
  });
  it("warns on malformed JSON without dropping valid talent files", async () => {
    const r = await scanT({ "bad.json": "{", "ok.json": [tal("ok")] });
    const exp = w("talents/bad.json", "invalidJson", detail);
    expect([ids(r), r.warnings]).toEqual([["ok"], exp]);
  });
  it("warns when a talent file root is not a JSON array", async () => {
    const r = await scanT({ "obj.json": {}, "ok.json": [tal("ok")] });
    const exp = w("talents/obj.json", "expectedArray");
    expect([ids(r), r.warnings]).toEqual([["ok"], exp]);
  });
  it("warns with entry index on schema errors keeping valid siblings", async () => {
    const r = await scanT({ "m.json": [tal("a"), tal("b", 9), tal("c")] });
    const exp = w("talents/m.json", "tooBig", { field: "1.tier" });
    expect([ids(r), r.warnings]).toEqual([["a", "c"], exp]);
  });
  it("keeps first entry and warns on duplicate ids within and across files", async () => {
    const a = [tal("g", 1, "1"), tal("G", 2, "2")];
    const r = await scanT({ "a.json": a, "b.json": [tal("G", 3, "3")] });
    expect(r.talents.map((t) => `${t.id}:${t.en?.name}`)).toEqual(["g:1"]);
    expect(r.warnings).toEqual([
      ...dupId("talents/a.json", "g"),
      ...dupId("talents/b.json", "g"),
    ]);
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
    const exp = w("talents/custom", "notADirectory");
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
      ...dupId("talents/custom/a.json", "g"),
      ...dupId("talents/custom/b.json", "hb"),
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
      ...w("talents/custom/bad.json", "invalidJson", detail),
      ...w("talents/custom/mix.json", "tooBig", { field: "1.tier" }),
      ...w("talents/custom/obj.json", "expectedArray"),
    ]);
  });
  it("returns sources map of talent ids to official and custom filenames", async () => {
    const root = await mk({ "core.json": [tal("Grit")] });
    await mk({ "hb.json": [tal("HB")] }, "talents/custom", root);
    const got = Object.fromEntries((await scanTalentsDir(root)).sources);
    expect(got).toEqual({
      grit: "talents/core.json",
      hb: "talents/custom/hb.json",
    });
  });
  it("validates talent descriptions and deduplicates missing refs per talent", () => {
    const d = td("grit", "[[bogus:x]] [[states:bad]]", "[[STATES:Bad|Bad]]");
    const rules = { states: { type: "states", label: "States", entries: [] } };
    expect(validateTalentRuleRefs([{ ...d, isCustom: false }], rules)).toEqual([
      ...w("talents", "unknownRuleType", { ref: "bogus:x" }),
      ...w("talents", "unknownRule", { ref: "states:bad" }),
    ]);
  });
  it("warns on unresolved rule and talent refs in official and custom talents", async () => {
    const root = await mk({ "states.json": rf("staggered") }, "rules");
    const off = td("grit", "[[bogus:x]]", "[[states:bad]]");
    const cus = td("hb", "[[talents:nope]]", "D");
    await mk({ "core.json": [off] }, "talents", root);
    await mk({ "hb.json": [cus] }, "talents/custom", root);
    const r = await scanDataDir(root);
    expect(r.ok && ids(r.data)).toEqual(["grit", "hb"]);
    expect(r.ok && r.data.warnings).toEqual([
      ...w("talents/core.json", "unknownRuleType", { ref: "bogus:x" }),
      ...w("talents/core.json", "unknownRule", { ref: "states:bad" }),
      ...w("talents/custom/hb.json", "unknownTalent", { ref: "talents:nope" }),
    ]);
  });
  it("produces zero warnings for valid rule and talent refs in talent descriptions", async () => {
    const rls = { "states.json": rf("prone"), "qualities.json": rf("pierce") };
    const root = await mk(rls, "rules");
    const off = td("grit", "[[states:prone]]", "[[talents:hb|HB]]");
    const cus = td("hb", "[[qualities:pierce]]", "[[TALENTS:Grit]]");
    await mk({ "core.json": [off] }, "talents", root);
    await mk({ "hb.json": [cus] }, "talents/custom", root);
    const r = await scanDataDir(root);
    expect(r.ok && r.data.warnings).toEqual([]);
  });
});
