import * as fs from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { scanMusicDataDir as scan } from "./music-scanner.ts";

const dirs: string[] = [];
const mkDir = async () => {
  const d = await fs.mkdtemp(join(tmpdir(), "dm-m-"));
  dirs.push(d);
  return d;
};
afterEach(async () => {
  const o = { recursive: true, force: true };
  for (const d of dirs.splice(0)) await fs.rm(d, o);
});

const ID = "dQw4w9WgXcQ";
const SCHEMA = "../../schemas/music.schema.json";
const tr = (title: string, url = `https://youtu.be/${ID}`) => ({ title, url });
const err = (code: string) => ({ ok: false, error: { code, params: {} } });
const w = (path: string, code: string, params: object = {}) => [
  { path, code, params },
];
const ids = (d: { tracks: { id: string }[] }) => d.tracks.map((t) => t.id);
// Scope "." is `common/`, any other scope is a World under `worlds/`.
const scopeDir = (root: string, scope: string) =>
  scope === "." ? join(root, "common") : join(root, "worlds", scope);
async function mk(files: Record<string, unknown>) {
  const root = await mkDir();
  for (const [scope, v] of Object.entries(files)) {
    const d = scopeDir(root, scope);
    await fs.mkdir(d, { recursive: true });
    // A list of tracks is written as the file shape `{ $schema, entries }`.
    const file = Array.isArray(v) ? { $schema: SCHEMA, entries: v } : v;
    const s = typeof file === "string" ? file : JSON.stringify(file);
    await fs.writeFile(join(d, "music.json"), s);
  }
  return root;
}
async function scanOk(root: string) {
  const res = await scan(root);
  if (!res.ok) throw new Error(res.error.code);
  return res.data;
}
const scanF = async (f: Record<string, unknown>) => scanOk(await mk(f));
async function locked(path: string, fn: () => Promise<void>) {
  await fs.chmod(path, 0o000);
  try {
    await fn();
  } finally {
    await fs.chmod(path, 0o700);
  }
}

describe("scanMusicDataDir", () => {
  it("returns error when DATA_DIR is undefined or blank", async () => {
    const exp = err("dataDirNotConfigured");
    for (const v of [undefined, "", "   "]) expect(await scan(v)).toEqual(exp);
  });
  it("returns error when DATA_DIR does not exist", async () => {
    expect(await scan(join(await mkDir(), "no"))).toEqual(
      err("dataDirMissing"),
    );
  });
  it("returns error when DATA_DIR is not a directory", async () => {
    const p = join(await mkDir(), "f.txt");
    await fs.writeFile(p, "x");
    expect(await scan(p)).toEqual(err("dataDirNotDirectory"));
  });
  it("returns error when DATA_DIR is not readable", async () => {
    const d = await mkDir();
    await locked(d, async () => {
      expect(await scan(d)).toEqual(err("dataDirUnreadable"));
    });
  });
  it("leaves the warning on a worlds/ file to /api/worlds", async () => {
    const root = await mkDir();
    await fs.writeFile(join(root, "worlds"), "x");
    expect(await scanOk(root)).toEqual({ tracks: [], warnings: [] });
  });
  it("scans global music.json with world null and /<videoId> ids", async () => {
    const d = await scanF({ ".": [tr("Tavern")] });
    const t0 = { id: `/${ID}`, title: "Tavern", videoId: ID, world: null };
    expect(d).toEqual({ tracks: [t0], warnings: [] });
  });
  it("gives duplicate videos in one file distinct ids", async () => {
    const d = await scanF({ ".": [tr("A"), tr("B", ID), tr("C")] });
    expect(ids(d)).toEqual([`/${ID}`, `/${ID}~2`, `/${ID}~3`]);
  });
  it("keeps ids stable when entries are inserted or reordered", async () => {
    const x = "xxxxxxxxxxx";
    const before = await scanF({ a: [tr("A", ID), tr("X", x)] });
    const after = await scanF({
      a: [tr("X", x), tr("New", "nnnnnnnnnnn"), tr("A", ID)],
    });
    const byTitle = (d: typeof before) =>
      Object.fromEntries(d.tracks.map((t) => [t.title, t.id]));
    expect(byTitle(after)).toMatchObject({
      A: byTitle(before).A,
      X: byTitle(before).X,
    });
  });
  it("returns empty tracks and warnings when music.json is missing", async () => {
    const root = await mkDir();
    await fs.mkdir(join(root, "worlds", "alpha"), { recursive: true });
    expect(await scanOk(root)).toEqual({ tracks: [], warnings: [] });
  });
  it("scans sorted worlds, whatever their names, and skips hidden dirs", async () => {
    const f = {
      ".git": [tr("S")],
      ".": [tr("G")],
      z: [tr("Z")],
      rules: [tr("R")],
    };
    const root = await mk({ ...f, a: [tr("A")] });
    await fs.writeFile(
      join(root, "music.json"),
      JSON.stringify({ entries: [tr("Old")] }),
    );
    const d = await scanOk(root);
    const got = d.tracks.map((t) => `${t.id}:${t.world}`);
    const exp = [`/${ID}:null`, `a/${ID}:a`, `rules/${ID}:rules`, `z/${ID}:z`];
    expect([got, d.warnings]).toEqual([exp, []]);
  });
  it("warns when music.json is a directory or symlink", async () => {
    const root = await mk({ beta: [tr("Ok")] });
    const ext = join(await mk({ ".": [tr("Ext")] }), "common", "music.json");
    await fs.mkdir(join(root, "common", "music.json"), { recursive: true });
    await fs.mkdir(join(root, "worlds", "alpha"));
    await fs.symlink(ext, join(root, "worlds", "alpha", "music.json"));
    const d = await scanOk(root);
    const exp = [
      ...w("common/music.json", "notAFile"),
      ...w("worlds/alpha/music.json", "notAFile"),
    ];
    expect([ids(d), d.warnings]).toEqual([[`beta/${ID}`], exp]);
  });
  it("warns on malformed JSON without blocking other scopes", async () => {
    const d = await scanF({ ".": "{ bad", alpha: [tr("Ok")] });
    const exp = w("common/music.json", "invalidJson", {
      line: 1,
      column: 3,
    });
    expect([ids(d), d.warnings]).toEqual([[`alpha/${ID}`], exp]);
  });
  it("warns when music.json is unreadable", async () => {
    const root = await mk({ ".": [tr("No")] });
    await locked(join(root, "common", "music.json"), async () => {
      const d = await scanOk(root);
      const exp = w("common/music.json", "readDenied");
      expect([d.tracks, d.warnings]).toEqual([[], exp]);
    });
  });
  it("warns with its own code when music.json is a top-level array", async () => {
    const d = await scanF({
      ".": JSON.stringify([tr("Old")]),
      alpha: [tr("Ok")],
    });
    const exp = w("common/music.json", "musicFileIsArray");
    expect([ids(d), d.warnings]).toEqual([[`alpha/${ID}`], exp]);
  });
  it("warns when music.json has no entries list", async () => {
    const d = await scanF({ ".": { title: "Obj" }, alpha: [tr("Ok")] });
    const exp = w("common/music.json", "invalidType", { field: "entries" });
    expect([ids(d), d.warnings]).toEqual([[`alpha/${ID}`], exp]);
  });
  it("loads entries whether or not the file names its $schema", async () => {
    const d = await scanF({ ".": { entries: [tr("Bare")] } });
    expect(d.tracks.map((t) => t.title)).toEqual(["Bare"]);
    expect(d.warnings).toEqual([]);
  });
  it("warns on invalid entries keeping valid siblings with original indices", async () => {
    const bad = { title: "Bad", url: "nope" };
    const d = await scanF({ alpha: [tr("A"), bad, tr("C", "ccccccccccc")] });
    const got = d.tracks.map((t) => `${t.id}:${t.title}`);
    const exp = [`alpha/${ID}:A`, "alpha/ccccccccccc:C"];
    const warn = w("worlds/alpha/music.json", "invalidYoutubeUrl", {
      field: "entries.1.url",
    });
    expect([got, d.warnings]).toEqual([exp, warn]);
  });
  it("keeps global ids distinct from a world named global", async () => {
    const d = await scanF({ ".": [tr("G")], global: [tr("W")] });
    expect(ids(d)).toEqual([`/${ID}`, `global/${ID}`]);
  });
});
