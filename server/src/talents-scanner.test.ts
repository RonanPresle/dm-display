import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { scanRulesDir } from "./rules-scanner.ts";
import { scanDataDir } from "./scanner.ts";
import { scanTalentsDir } from "./talents-scanner.ts";

const dirs: string[] = [];
async function mkDir() {
  const d = await mkdtemp(join(tmpdir(), "dm-talents-"));
  dirs.push(d);
  return d;
}
afterEach(async () => {
  await Promise.all(
    dirs.splice(0).map((d) => rm(d, { recursive: true, force: true })),
  );
});

const tal = (id: string, tier = 1, name = id) => ({
  id,
  tier,
  activation: "passive",
  ranked: false,
  en: { name, description: "D" },
});
const writeFiles = async (
  root: string,
  sub: string,
  files: Record<string, unknown>,
) => {
  await mkdir(join(root, sub), { recursive: true });
  for (const [f, v] of Object.entries(files))
    await writeFile(
      join(root, sub, f),
      typeof v === "string" ? v : JSON.stringify(v),
    );
};

describe("talents scanner", () => {
  it("skips rules/talents.json as a reserved rule type with warning", async () => {
    const root = await mkDir();
    const rf = { entries: [{ id: "a", name: "A", description: "D" }] };
    await writeFiles(root, "rules", { "talents.json": rf, "states.json": rf });
    const res = await scanRulesDir(root);
    expect(Object.keys(res.rules)).toEqual(["states"]);
    expect(res.warnings).toEqual([
      {
        world: "rules",
        filename: "talents.json",
        message:
          'Reserved rule type "talents"; place talents in DATA_DIR/talents/',
      },
    ]);
  });

  it("excludes talents directories from discovered worlds case-insensitively", async () => {
    const root = await mkDir();
    for (const d of ["alpha", "talents", "Talents"]) await mkdir(join(root, d));
    const res = await scanDataDir(root);
    expect(res.ok && res.data.worlds).toEqual([
      { name: "alpha", hasScenario: false },
    ]);
  });

  it("returns empty talents and warnings when talents folder is missing", async () => {
    expect(await scanTalentsDir(await mkDir())).toEqual({
      talents: [],
      warnings: [],
    });
  });

  it("scans talents from a case-insensitive Talents directory", async () => {
    const root = await mkDir();
    await writeFiles(root, "Talents", { "core.json": [tal("grit")] });
    const res = await scanDataDir(root);
    expect(
      res.ok && [res.data.talents.map((t) => t.id), res.data.worlds],
    ).toEqual([["grit"], []]);
  });

  it("loads multiple files sorted by tier ascending then id ascending", async () => {
    const root = await mkDir();
    await writeFiles(root, "talents", {
      "z.json": [tal("alpha", 3), tal("zeta", 1)],
      "a.json": [tal("bravo", 1), tal("delta", 2)],
    });
    const res = await scanTalentsDir(root);
    expect([res.talents.map((t) => [t.tier, t.id]), res.warnings]).toEqual([
      [
        [1, "bravo"],
        [1, "zeta"],
        [2, "delta"],
        [3, "alpha"],
      ],
      [],
    ]);
  });

  it("ignores non-json, hidden files, subdirectories, and symlinks", async () => {
    const root = await mkDir();
    const ext = join(await mkDir(), "ext.json");
    await writeFile(ext, JSON.stringify([tal("ext")]));
    await writeFiles(root, "talents", {
      "ok.json": [tal("ok")],
      "notes.txt": "hi",
      ".hidden.json": [tal("hid")],
    });
    await writeFiles(root, "talents/sub.json", { "nested.json": [tal("sub")] });
    await symlink(ext, join(root, "talents", "link.json"));
    const res = await scanTalentsDir(root);
    expect([res.talents.map((t) => t.id), res.warnings]).toEqual([["ok"], []]);
  });

  it("warns when talents is a file or symlink instead of a directory", async () => {
    const [fRoot, lRoot] = [await mkDir(), await mkDir()];
    await writeFile(join(fRoot, "talents"), "x");
    await symlink(await mkDir(), join(lRoot, "talents"));
    const exp = [
      {
        world: "talents",
        filename: "talents",
        message: "talents is not a directory",
      },
    ];
    expect((await scanTalentsDir(fRoot)).warnings).toEqual(exp);
    expect((await scanTalentsDir(lRoot)).warnings).toEqual(exp);
  });

  it("warns on malformed JSON without dropping valid talent files", async () => {
    const root = await mkDir();
    await writeFiles(root, "talents", {
      "bad.json": "{",
      "ok.json": [tal("ok")],
    });
    const res = await scanTalentsDir(root);
    expect(res.talents.map((t) => t.id)).toEqual(["ok"]);
    expect(res.warnings).toEqual([
      {
        world: "talents",
        filename: "bad.json",
        message: expect.stringMatching(/invalid json/i),
      },
    ]);
  });

  it("warns when a talent file root is not a JSON array", async () => {
    const root = await mkDir();
    await writeFiles(root, "talents", {
      "obj.json": {},
      "ok.json": [tal("ok")],
    });
    const res = await scanTalentsDir(root);
    expect(res.talents.map((t) => t.id)).toEqual(["ok"]);
    expect(res.warnings).toEqual([
      {
        world: "talents",
        filename: "obj.json",
        message: "Expected a JSON array of talents",
      },
    ]);
  });

  it("warns with entry index on schema errors while keeping valid siblings", async () => {
    const root = await mkDir();
    await writeFiles(root, "talents", {
      "mix.json": [tal("ok1"), tal("bad", 9), tal("ok2")],
    });
    const res = await scanTalentsDir(root);
    expect(res.talents.map((t) => t.id)).toEqual(["ok1", "ok2"]);
    expect(res.warnings).toEqual([
      {
        world: "talents",
        filename: "mix.json",
        message: expect.stringMatching(/1.*tier:/),
      },
    ]);
  });

  it("keeps first entry and warns on duplicate ids within and across files", async () => {
    const root = await mkDir();
    await writeFiles(root, "talents", {
      "a.json": [tal("grit", 1, "First"), tal("GRIT", 2, "Intra")],
      "b.json": [tal("Grit", 3, "Cross")],
    });
    const res = await scanTalentsDir(root);
    expect(res.talents.map((t) => [t.id, t.en?.name])).toEqual([
      ["grit", "First"],
    ]);
    expect(res.warnings).toEqual([
      {
        world: "talents",
        filename: "a.json",
        message: 'Duplicate talent id "grit"',
      },
      {
        world: "talents",
        filename: "b.json",
        message: 'Duplicate talent id "grit"',
      },
    ]);
  });
});
