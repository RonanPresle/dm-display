import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { validateTalentRuleRefs } from "./rules-scanner.ts";
import { openContent } from "./content.ts";
import { ENDPOINTS } from "./app.ts";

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
  return { ...b, id, tier, name, description: "D" };
};
const td = (id: string, fr: string, en: string) => ({
  ...tal(id),
  description: { fr, en },
});
const rf = (id: string) => ({ entries: [{ id, name: id, description: "D" }] });
const FILE = "common/talents.json";
const w = (code: string, params: object = {}) => [{ path: FILE, code, params }];
const dupId = (i: number, id: string) =>
  w("duplicateTalentId", { field: `entries.${i}.id`, id });
const ids = (r: { talents: { id: string }[] }) => r.talents.map((t) => t.id);
/** A list is the content of `entries`; a string is written as is. */
async function mk(talents: unknown, root?: string) {
  const dir = root ?? (await mkDir());
  await mkdir(join(dir, "common"), { recursive: true });
  const file = Array.isArray(talents)
    ? { $schema: "x.json", entries: talents }
    : talents;
  const s = typeof file === "string" ? file : JSON.stringify(file);
  await writeFile(join(dir, FILE), s);
  return dir;
}
async function mkRules(files: Record<string, unknown>) {
  const root = await mkDir();
  await mkdir(join(root, "common", "rules"), { recursive: true });
  for (const [f, v] of Object.entries(files))
    await writeFile(join(root, "common", "rules", f), JSON.stringify(v));
  return root;
}
/** The Custom talents of the DATA_DIR at `root`, with the talent file warnings. */
async function scanCustomTalents(root: string) {
  const t = await openContent(root).talents();
  return { talents: t.items.filter((x) => x.isCustom), warnings: t.warnings };
}
const scanTalents = (root: string) =>
  ENDPOINTS["/api/talents"](openContent(root));
const scanT = async (talents: unknown) => scanCustomTalents(await mk(talents));

describe("talents scanner", () => {
  it("returns no Custom talent and no warning without common/talents.json", async () => {
    const r = await scanCustomTalents(await mkDir());
    expect(r).toEqual({ talents: [], warnings: [] });
  });
  it("loads the talents of common/talents.json, by tier then id", async () => {
    const r = await scanT([tal("a", 3), tal("z", 1), tal("b", 1)]);
    const got = r.talents.map((t) => `${t.tier}:${t.id}`);
    expect([got, r.warnings]).toEqual([["1:b", "1:z", "3:a"], []]);
  });
  it("no longer reads the common/talents/ folder", async () => {
    const root = await mkDir();
    await mkdir(join(root, "common", "talents"), { recursive: true });
    const old = JSON.stringify({ entries: [tal("old")] });
    await writeFile(join(root, "common", "talents", "old.json"), old);
    const r = await scanCustomTalents(root);
    expect(r).toEqual({ talents: [], warnings: [] });
  });
  it("warns when talents.json is a folder or a symlink", async () => {
    const [dRoot, lRoot] = [await mkDir(), await mkDir()];
    await mkdir(join(dRoot, FILE), { recursive: true });
    const ext = await mk([tal("e")]);
    await mkdir(join(lRoot, "common"));
    await symlink(join(ext, FILE), join(lRoot, FILE));
    const exp = { talents: [], warnings: w("notAFile") };
    expect(await scanCustomTalents(dRoot)).toEqual(exp);
    expect(await scanCustomTalents(lRoot)).toEqual(exp);
  });
  it("warns on malformed JSON", async () => {
    const r = await scanT("{");
    const exp = w("invalidJson", { line: 1, column: 2 });
    expect([ids(r), r.warnings]).toEqual([[], exp]);
  });
  it("drops an invalid entry alone, with a warning on its field", async () => {
    const r = await scanT([tal("bad", 9), tal("ok")]);
    expect(ids(r)).toEqual(["ok"]);
    expect(r.warnings).toMatchObject([
      { path: FILE, params: { field: "entries.0.tier" } },
    ]);
  });
  it("keeps the first entry and warns on duplicate ids", async () => {
    const r = await scanT([tal("g", 1, "1"), tal("G", 2, "2")]);
    expect(r.talents.map((t) => [t.id, t.name])).toEqual([["g", "1"]]);
    expect(r.warnings).toEqual(dupId(1, "g"));
  });
  it("tags every file talent isCustom: true", async () => {
    const r = await scanT([tal("mine")]);
    expect([r.talents, r.warnings]).toEqual([
      [{ ...tal("mine"), isCustom: true }],
      [],
    ]);
  });
  it("drops a talent reusing an Official id and warns", async () => {
    const r = await scanT([tal("grit", 2, "Mine"), tal("hb", 1)]);
    expect([ids(r), r.warnings]).toEqual([["hb"], dupId(0, "grit")]);
  });
  it("merges Official talents with an empty DATA_DIR", async () => {
    const r = await scanTalents(await mkDir());
    expect(r.talents.map((t) => t.id)).toEqual(
      expect.arrayContaining(["grit", "parry"]),
    );
    expect(r.talents.every((t) => !t.isCustom)).toBe(true);
    expect(r.warnings).toEqual([]);
  });
  it("lists Official then Custom talents by tier and id, with isCustom", async () => {
    const root = await mk([tal("hb", 1), tal("hb2", 2)]);
    const r = await scanTalents(root);
    const rows = r.talents.map((t) => `${t.tier}:${t.id}:${t.isCustom}`);
    const at = (id: string) => rows.indexOf(id);
    expect(at("1:hamstring-shot:false")).toBeLessThan(at("1:hb:true"));
    expect(at("1:hb:true")).toBeLessThan(at("1:jump-up:false"));
    expect(at("2:fan-the-hammer:false")).toBeLessThan(at("2:hb2:true"));
    expect(at("2:hb2:true")).toBeLessThan(at("2:heightened-awareness:false"));
  });
  it("validates talent descriptions and deduplicates missing refs per talent", () => {
    const d = td("hb", "[[bogus:x]] [[states:bad]]", "[[STATES:Bad|Bad]]");
    const rules = { states: [], qualities: [], skills: [] };
    const talents = [{ ...d, isCustom: true }];
    const fileOf = () => FILE;
    expect(validateTalentRuleRefs(talents, rules, fileOf)).toEqual([
      ...w("unknownRuleType", { ref: "bogus:x" }),
      ...w("unknownRule", { ref: "states:bad" }),
    ]);
  });
  it("warns on unresolved refs in Custom talents only", async () => {
    const root = await mkRules({ "states.json": rf("staggered") });
    const cus = td("hb", "[[bogus:x]] [[talents:nope]]", "[[states:bad]]");
    await mk([cus], root);
    const r = await scanTalents(root);
    expect(r.warnings).toEqual([
      ...w("unknownRuleType", { ref: "bogus:x" }),
      ...w("unknownTalent", { ref: "talents:nope" }),
      ...w("unknownRule", { ref: "states:bad" }),
    ]);
  });
  it("resolves Custom refs to Official and Custom talents and rules", async () => {
    const rls = { "states.json": rf("prone"), "qualities.json": rf("keen") };
    const root = await mkRules(rls);
    const cus = td(
      "hb",
      "[[qualities:keen]] [[states:prone]]",
      "[[TALENTS:Grit]]",
    );
    await mk([cus, td("hb2", "[[talents:hb|HB]]", "D")], root);
    const r = await scanTalents(root);
    expect(r.warnings).toEqual([]);
  });
});
