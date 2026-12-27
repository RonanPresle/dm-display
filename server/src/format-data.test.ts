import {
  cp,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { runCli } from "./format-data.ts";
import { runCli as validate } from "./validate-data.ts";

const FIXTURES = fileURLToPath(
  new URL("../../e2e/fixtures/data", import.meta.url),
);

let root = "";
let out: string[] = [];
let err: string[] = [];
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "dm-format-data-"));
  out = [];
  err = [];
  vi.spyOn(process.stdout, "write").mockImplementation((s) => {
    out.push(String(s));
    return true;
  });
  vi.spyOn(console, "error").mockImplementation((s: unknown) => {
    err.push(String(s));
  });
});
afterEach(async () => {
  vi.restoreAllMocks();
  await rm(root, { recursive: true, force: true });
});

async function put(path: string, data: unknown) {
  await mkdir(dirname(join(root, path)), { recursive: true });
  await writeFile(
    join(root, path),
    typeof data === "string" || Buffer.isBuffer(data)
      ? data
      : JSON.stringify(data),
  );
}
const text = (path: string) => readFile(join(root, path), "utf8");
const canonical = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;
const run = () => runCli([], root);

/** Every file under DATA_DIR with its bytes. */
async function snapshot() {
  const files = await readdir(root, { recursive: true, withFileTypes: true });
  const paths = files
    .filter((f) => f.isFile())
    .map((f) => join(f.parentPath, f.name));
  return Object.fromEntries(
    await Promise.all(
      paths.sort().map(async (p) => [p, await readFile(p, "base64")]),
    ),
  );
}

const npc = {
  type: "minion",
  name: "Guard",
  characteristics: {
    brawn: 2,
    agility: 2,
    intellect: 2,
    cunning: 2,
    willpower: 2,
    presence: 2,
  },
  soak: 2,
  woundThreshold: 4,
  defense: { melee: 0, ranged: 0 },
  nickname: "kept",
};
const rule = { id: "dazed", name: "Dazed", description: "Sees stars." };
const track = { url: "https://youtu.be/dQw4w9WgXcQ", title: "Theme" };
const picture = { id: "map", file: "a.png", title: "Map", category: "map" };
const skill = { id: "brew", name: "Brewing", characteristic: "cunning" };

describe("format:data", () => {
  it("rewrites every data file in canonical form, keeping its content", async () => {
    const files: Record<string, unknown> = {
      "common/skills.json": { entries: [skill], extra: 1 },
      "common/rules/states.json": { entries: [rule] },
      "common/rules/qualities.json": { entries: [rule] },
      "common/music.json": { entries: [track] },
      "common/illustrations.json": { entries: [picture] },
      "worlds/w/music.json": { entries: [track] },
      "worlds/w/illustrations.json": { entries: [picture] },
      "worlds/w/npcs/guard.json": npc,
    };
    for (const [path, data] of Object.entries(files))
      await put(path, JSON.stringify(data, null, "\t").replace(/\n/g, "\r\n"));

    expect(await run()).toBe(0);

    for (const [path, data] of Object.entries(files))
      expect(await text(path)).toBe(canonical(data));
    expect(out.join("")).toContain("8 file(s) written, no warning.\n");
  });

  it("leaves a copy of the fixtures as clean as before, and a second run changes no bytes", async () => {
    await cp(FIXTURES, root, { recursive: true });
    // The fixtures hold deliberate warnings: formatting must change none.
    const warnings = async () => {
      out = [];
      await validate([], root);
      return out.join("");
    };
    const before = await warnings();
    // Only `broken.json`, not JSON on purpose, is reported.
    expect(await run()).toBe(1);
    expect(await warnings()).toBe(before);
    const first = await snapshot();
    out = [];
    expect(await run()).toBe(1);
    expect(await snapshot()).toEqual(first);
    expect(out.join("")).toContain("0 file(s) written");
  });

  it("reports a file that fails its schema and leaves it untouched", async () => {
    const files = {
      "common/skills.json": '{"entries":[{"id":"x"}]}',
      "common/music.json": "[]",
      "worlds/w/npcs/broken.json": "{",
      "worlds/w/npcs/half.json": '{"name":"Half"}',
    };
    for (const [path, data] of Object.entries(files)) await put(path, data);
    // Latin-1: rewriting it as UTF-8 would lose the accent for good.
    const latin1 = Buffer.from('{"entries":[],"by":"Andr\xe9"}', "latin1");
    await put("worlds/w/music.json", latin1);

    expect(await run()).toBe(1);

    for (const [path, data] of Object.entries(files))
      expect(await text(path)).toBe(data);
    expect(await readFile(join(root, "worlds/w/music.json"))).toEqual(latin1);
    const report = out.join("");
    expect(report).toContain(
      "common/skills.json: invalidField (field=entries.0.name)",
    );
    expect(report).toContain("common/music.json: catalogFileIsArray");
    expect(report).toContain("worlds/w/npcs/broken.json: invalidJson");
    expect(report).toContain("worlds/w/npcs/half.json: invalid");
    expect(report).toContain("worlds/w/music.json: readError");
  });

  it("fails naming DATA_DIR when it is unset or unusable", async () => {
    expect(await runCli([], undefined)).toBe(1);
    expect(err.at(-1)).toMatch(/DATA_DIR.*dataDirNotConfigured/);
    expect(await runCli([], join(root, "nope"))).toBe(1);
    expect(err.at(-1)).toMatch(/DATA_DIR.*dataDirMissing/);
  });

  it("writes nothing when given an argument", async () => {
    await put("common/skills.json", { entries: [] });
    expect(await runCli(["--dry-run"], root)).toBe(1);
    expect(err.at(-1)).toMatch(/^Usage: pnpm format:data/);
    expect(await text("common/skills.json")).toBe('{"entries":[]}');
  });
});
