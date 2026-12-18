import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { translationReportSchema } from "@dm-display/shared";

const entry = fileURLToPath(
  new URL("./validate-translations.ts", import.meta.url),
);
let root = "";
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "dm-validate-translations-"));
});
afterEach(() => rm(root, { recursive: true, force: true }));

async function put(path: string, data: unknown) {
  await mkdir(join(root, path, ".."), { recursive: true });
  await writeFile(join(root, path), JSON.stringify(data));
}
const run = (args: string[], env: Record<string, string> = {}) => {
  const { DATA_DIR: _, ...rest } = process.env;
  const r = spawnSync(process.execPath, [entry, ...args], {
    cwd: root,
    encoding: "utf8",
    env: { ...rest, ...env },
  });
  return { code: r.status, out: r.stdout, err: r.stderr };
};
const both = { fr: "Couché", en: "Prone" };
const talent = (id: string, name: unknown) => ({
  id,
  tier: 1,
  activation: "passive",
  ranked: false,
  name,
  description: both,
});

const npcStats = Object.fromEntries(
  "brawn,agility,intellect,cunning,willpower,presence"
    .split(",")
    .map((k) => [k, 2]),
);

async function seed() {
  await put("data/worlds/w/npcs/guard.json", {
    name: "Garde",
    type: "minion",
    characteristics: npcStats,
    soak: 1,
    woundThreshold: 4,
    defense: { melee: 0, ranged: 0 },
    abilities: [{ name: both, description: both }],
    notes: "Veille.",
  });
  await put("data/common/rules/states.json", {
    $schema: "../../../schemas/rules.schema.json",
    entries: [
      { id: "prone", name: both, description: both },
      { id: "dazed", name: "Hébété", description: { fr: "Sonné." } },
    ],
  });
  await put("data/common/talents/core.json", {
    entries: [talent("grit", "Cran")],
  });
  await put("data/common/talents/custom/home.json", {
    entries: [talent("dash", both)],
  });
  await put("data/common/skills.json", {
    entries: [
      {
        id: "snooping",
        name: "Fouine",
        characteristic: "cunning",
        description: "Fouiller.",
      },
      {
        id: "bluffing",
        name: { fr: "Bluff", en: "Bluffing" },
        characteristic: "presence",
        description: { fr: "Bluffer.", en: "Bluff." },
      },
    ],
  });
  await put("data/worlds/w/illustrations.json", {
    entries: [
      { id: "tavern", file: "t.png", title: "La taverne", category: "map" },
    ],
  });
  await mkdir(join(root, "data/worlds/w/images"), { recursive: true });
  await writeFile(join(root, "data/worlds/w/images/t.png"), "x");
}

describe("validate:translations", () => {
  it("lists missing Translations per file, item and field", async () => {
    await seed();
    const { code, out } = run([], { DATA_DIR: join(root, "data") });
    expect(code).toBe(0);
    expect(out).toBe(
      [
        "common/talents/core.json",
        "  Cran",
        "    grit.name: Cran",
        "common/rules/states.json",
        "  Hébété",
        "    dazed.name: Hébété",
        "    dazed.description: Sonné.",
        "common/skills.json",
        "  Fouine",
        "    snooping.name: Fouine",
        "    snooping.description: Fouiller.",
        "worlds/w/npcs/guard.json",
        "  Garde",
        "    name: Garde",
        "    notes: Veille.",
        "worlds/w/illustrations.json",
        "  La taverne",
        "    tavern.title: La taverne",
        "",
        "talents: 3 / 4 translated",
        "rules: 2 / 4 translated",
        "skills: 2 / 4 translated",
        "npcs: 2 / 4 translated",
        "illustrations: 0 / 1 translated",
        "",
      ].join("\n"),
    );
  });

  it("gives the same report as JSON with --json, reading DATA_DIR from .env", async () => {
    await seed();
    await writeFile(join(root, ".env"), "DATA_DIR=data\n");
    const { code, out } = run(["--json"]);
    expect(code).toBe(0);
    const report = translationReportSchema.parse(JSON.parse(out));
    expect(report.complete).toBe(false);
    expect(report.coverage).toEqual([
      { resource: "talents", translated: 3, total: 4 },
      { resource: "rules", translated: 2, total: 4 },
      { resource: "skills", translated: 2, total: 4 },
      { resource: "npcs", translated: 2, total: 4 },
      { resource: "illustrations", translated: 0, total: 1 },
    ]);
    expect(report.missing.map((m) => [m.file, m.name])).toEqual([
      ["common/talents/core.json", "Cran"],
      ["common/rules/states.json", "Hébété"],
      ["common/skills.json", "Fouine"],
      ["worlds/w/npcs/guard.json", "Garde"],
      ["worlds/w/illustrations.json", "La taverne"],
    ]);
  });

  it("says so when everything is translated", async () => {
    await put("data/common/rules/qualities.json", {
      entries: [{ id: "pierce", name: both, description: both }],
    });
    const { code, out } = run([], { DATA_DIR: join(root, "data") });
    expect(code).toBe(0);
    expect(out).toMatch(/^Every French text has an English translation\./);
  });

  it("warns that invalid files are not counted", async () => {
    await seed();
    await writeFile(join(root, "data/common/talents/bad.json"), "{");
    const { code, err } = run(["--json"], { DATA_DIR: join(root, "data") });
    expect(code).toBe(0);
    expect(err).toMatch(/1 validation warning\(s\): invalid entries/);
  });

  it("fails on a bad argument or an unusable DATA_DIR", () => {
    expect(run(["--yaml"])).toMatchObject({
      code: 1,
      err: expect.stringMatching(/Usage: pnpm validate:translations/),
    });
    expect(run([])).toMatchObject({
      code: 1,
      err: expect.stringMatching(/DATA_DIR.*dataDirNotConfigured/),
    });
  });
});
