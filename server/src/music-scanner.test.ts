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
const tr = (title: string, url = `https://youtu.be/${ID}`) => ({ title, url });
const err = (s: string) => ({ ok: false, error: expect.stringContaining(s) });
const w = (path: string, code: string, params: object = {}) => [
  { path, code, params },
];
const detail = { detail: expect.any(String) };
const ids = (d: { tracks: { id: string }[] }) => d.tracks.map((t) => t.id);
async function mk(files: Record<string, unknown>) {
  const root = await mkDir();
  for (const [scope, v] of Object.entries(files)) {
    const d = join(root, scope);
    await fs.mkdir(d, { recursive: true });
    const s = typeof v === "string" ? v : JSON.stringify(v);
    await fs.writeFile(join(d, "music.json"), s);
  }
  return root;
}
async function scanOk(root: string) {
  const res = await scan(root);
  if (!res.ok) throw new Error(res.error);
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
    const exp = { ok: false, error: "DATA_DIR is not configured" };
    for (const v of [undefined, "", "   "]) expect(await scan(v)).toEqual(exp);
  });
  it("returns error when DATA_DIR does not exist", async () => {
    expect(await scan(join(await mkDir(), "no"))).toEqual(
      err("does not exist"),
    );
  });
  it("returns error when DATA_DIR is not a directory", async () => {
    const p = join(await mkDir(), "f.txt");
    await fs.writeFile(p, "x");
    expect(await scan(p)).toEqual(err("not a directory"));
  });
  it("returns error when DATA_DIR is not readable", async () => {
    const d = await mkDir();
    await locked(d, async () => {
      expect(await scan(d)).toEqual(err("is not readable"));
    });
  });
  it("scans global music.json with world null and /<index> ids", async () => {
    const d = await scanF({ ".": [tr("Tavern"), tr("Boss", ID)] });
    const t0 = { id: "/0", title: "Tavern", videoId: ID, world: null };
    const t1 = { id: "/1", title: "Boss", videoId: ID, world: null };
    expect(d).toEqual({ tracks: [t0, t1], warnings: [] });
  });
  it("returns empty tracks and warnings when music.json is missing", async () => {
    const root = await mkDir();
    await fs.mkdir(join(root, "alpha"));
    expect(await scanOk(root)).toEqual({ tracks: [], warnings: [] });
  });
  it("scans sorted worlds and skips hidden, rules, and talents dirs", async () => {
    const skip = ".git rules Rules talents Talents".split(" ");
    const sk = Object.fromEntries(skip.map((k) => [k, [tr("Skip")]]));
    const f = { ...sk, ".": [tr("G")], z: [tr("Z")], a: [tr("A")] };
    const d = await scanF(f);
    const got = d.tracks.map((t) => `${t.id}:${t.world}`);
    const exp = ["/0:null", "a/0:a", "z/0:z"];
    expect([got, d.warnings]).toEqual([exp, []]);
  });
  it("warns when music.json is a directory or symlink", async () => {
    const root = await mk({ beta: [tr("Ok")] });
    const ext = join(await mk({ ".": [tr("Ext")] }), "music.json");
    for (const d of ["music.json", "alpha"]) await fs.mkdir(join(root, d));
    await fs.symlink(ext, join(root, "alpha", "music.json"));
    const d = await scanOk(root);
    const exp = [
      ...w("music.json", "notAFile"),
      ...w("alpha/music.json", "notAFile"),
    ];
    expect([ids(d), d.warnings]).toEqual([["beta/0"], exp]);
  });
  it("warns on malformed JSON without blocking other scopes", async () => {
    const d = await scanF({ ".": "{ bad", alpha: [tr("Ok")] });
    const exp = w("music.json", "invalidJson", detail);
    expect([ids(d), d.warnings]).toEqual([["alpha/0"], exp]);
  });
  it("warns when music.json is unreadable", async () => {
    const root = await mk({ ".": [tr("No")] });
    await locked(join(root, "music.json"), async () => {
      const d = await scanOk(root);
      const exp = w("music.json", "readError", detail);
      expect([d.tracks, d.warnings]).toEqual([[], exp]);
    });
  });
  it("warns when music.json root is not a JSON array", async () => {
    const d = await scanF({ ".": { title: "Obj" }, alpha: [tr("Ok")] });
    const exp = w("music.json", "expectedArray");
    expect([ids(d), d.warnings]).toEqual([["alpha/0"], exp]);
  });
  it("warns on invalid entries keeping valid siblings with original indices", async () => {
    const bad = { title: "Bad", url: "nope" };
    const d = await scanF({ alpha: [tr("A"), bad, tr("C")] });
    const got = d.tracks.map((t) => `${t.id}:${t.title}`);
    const exp = ["alpha/0:A", "alpha/2:C"];
    const warn = w("alpha/music.json", "invalidYoutubeUrl", { field: "1.url" });
    expect([got, d.warnings]).toEqual([exp, warn]);
  });
  it("keeps global ids distinct from a world named global", async () => {
    const d = await scanF({ ".": [tr("G")], global: [tr("W")] });
    expect(ids(d)).toEqual(["/0", "global/0"]);
  });
});
