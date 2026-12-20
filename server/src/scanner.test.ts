import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { RuleEntry } from "@dm-display/shared";
import { afterEach, describe, expect, it } from "vitest";
import { openContent } from "./content.ts";
import { ENDPOINTS } from "./app.ts";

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
/** `GET /api/npcs` over the DATA_DIR at `root`. */
const scanOk = (root: string) => ENDPOINTS["/api/npcs"](openContent(root));
const scanWorlds = (root: string) =>
  ENDPOINTS["/api/worlds"](openContent(root));
/** The Custom Rules of the DATA_DIR at `root`, with the rule file warnings. */
async function scanRulesDir(root: string) {
  const r = await openContent(root).rules();
  const custom = (l: RuleEntry[]) => l.filter((e) => r.fileOf(e) !== undefined);
  return {
    states: custom(r.states),
    qualities: custom(r.qualities),
    warnings: r.warnings,
  };
}
const warn = (path: string, code: string, params: object = {}) => [
  { path, code, params },
];
const guardRef = (code: string, ref: string) =>
  warn("worlds/alpha/npcs/guard.json", code, { ref });
const idWarn = (code: string, field: string, id: string) =>
  warn("worlds/alpha/npcs/guard.json", code, { field, id });
const talent = (id: string, ranked: boolean) => ({
  id,
  tier: 1,
  activation: "passive",
  ranked,
  name: id,
  description: "D",
});
/** A DATA_DIR with one Skill, two talents and one quality. */
async function mkRefs(rules: Record<string, unknown> = {}) {
  const root = await mkRules({ "qualities.json": rf("keen"), ...rules });
  const entries = [talent("grit", true), talent("tough", false)];
  const skill = {
    id: "knowledge-limbes",
    name: "Limbes",
    characteristic: "intellect",
    description: "D",
  };
  await mkdir(join(root, "common/talents"), { recursive: true });
  await writeFile(
    join(root, "common/talents/core.json"),
    JSON.stringify({ entries }),
  );
  await writeFile(
    join(root, "common/skills.json"),
    JSON.stringify({ entries: [skill] }),
  );
  return root;
}

describe("GET /api/npcs", () => {
  it("reads an NPC file with $schema, leaving it out of the record", async () => {
    const root = await makeTempDir();
    const $schema = "../../../schemas/npc.schema.json";
    await writeNpc(root, "alpha", "guard.json", { $schema, ...npc("Guard") });
    const data = await scanOk(root);
    expect(data.warnings).toEqual([]);
    expect(data.npcs).toHaveLength(1);
    expect(data.npcs[0]).not.toHaveProperty("$schema");
  });

  it("reads Worlds only under worlds/, whatever their names", async () => {
    const root = await makeTempDir();
    await writeNpc(root, "rules", "guard.json", npc("Guard"));
    await mkdir(join(root, "stray", "npcs"), { recursive: true });
    await writeFile(join(root, "stray", "npcs", "x.json"), "{");
    const d = await scanOk(root);
    expect([d.npcs.map((n) => [n.id, n.world]), d.warnings]).toEqual([
      [["rules/guard", "rules"]],
      [],
    ]);
  });

  it("leaves the warning on a worlds/ file to /api/worlds", async () => {
    const root = await makeTempDir();
    await writeFile(join(root, "worlds"), "not a dir");
    expect(await scanOk(root)).toEqual({ npcs: [], warnings: [] });
  });

  it("discovers sorted world directories and ignores files and hidden entries", async () => {
    const root = await makeTempDir();
    await mkdir(join(root, "worlds", "zephyr"), { recursive: true });
    await mkdir(join(root, "worlds", "alder"));
    await mkdir(join(root, "worlds", ".hidden"));
    await writeFile(join(root, "worlds", "readme.txt"), "top-level file");
    await writeFile(join(root, "worlds", ".DS_Store"), "");

    expect(await scanWorlds(root)).toEqual({
      worlds: [
        { name: "alder", hasScenario: false },
        { name: "zephyr", hasScenario: false },
      ],
      warnings: [],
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

    expect(await scanWorlds(root)).toEqual({
      worlds: [
        { name: "alpha", hasScenario: true },
        { name: "beta", hasScenario: false },
        { name: "delta", hasScenario: false },
        { name: "gamma", hasScenario: false },
      ],
      warnings: [],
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
    expect(data.warnings).toEqual(
      warn("worlds/alpha/npcs/broken.json", "invalidJson", {
        line: 1,
        column: 3,
      }),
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

  it("skips hidden files, dirs and symlinks in rules, warning on non-JSON", async () => {
    const ext = join(await makeTempDir(), "ext.json");
    await writeFile(ext, JSON.stringify(rf("x")));
    const f = { "states.json": rf("a"), "a.txt": "hi", ".h.json": rf("h") };
    const root = await mkRules(f);
    await mkdir(join(root, "common", "rules", "qualities.json"));
    await symlink(ext, join(root, "common", "rules", "link.json"));
    const d = await scanRulesDir(root);
    expect([d.states, d.qualities, d.warnings]).toEqual([
      rf("a").entries,
      [],
      warn("common/rules/a.txt", "unknownRulesFile"),
    ]);
  });

  it("warns when rules is a file or symlink instead of a directory", async () => {
    const [fileRoot, linkRoot] = [await makeTempDir(), await makeTempDir()];
    await mkdir(join(fileRoot, "common"));
    await mkdir(join(linkRoot, "common"));
    await writeFile(join(fileRoot, "common", "rules"), "not a dir");
    await symlink(await makeTempDir(), join(linkRoot, "common", "rules"));
    const expected = warn("common/rules", "notADirectory");
    expect((await scanRulesDir(fileRoot)).warnings).toEqual(expected);
    expect((await scanRulesDir(linkRoot)).warnings).toEqual(expected);
  });

  it("warns on rule schema violations", async () => {
    const bad = { entries: [{ id: "a", name: "" }] };
    const d = await scanRulesDir(await mkRules({ "states.json": bad }));
    expect([d.states, d.warnings]).toEqual([
      [],
      [
        ...rWarn("states.json", "tooSmall", { field: "entries.0.name" }),
        // A missing free text matches neither a string nor `{ fr, en }`.
        ...rWarn("states.json", "invalidField", {
          field: "entries.0.description",
        }),
      ],
    ]);
  });

  it("returns empty rules and warnings when rules folder is missing", async () => {
    const empty = { states: [], qualities: [], warnings: [] };
    expect(await scanRulesDir(await makeTempDir())).toEqual(empty);
  });

  it("warns on unknown rule when rules folder is missing without dropping NPC", async () => {
    const root = await makeTempDir();
    await writeNpc(root, "alpha", "guard.json", {
      ...npc("Guard"),
      notes: "Applies [[states:stunned]]",
    });
    const d = await scanOk(root);
    expect(d.npcs.map((n) => n.id)).toEqual(["alpha/guard"]);
    expect(d.warnings).toEqual(guardRef("unknownRule", "states:stunned"));
  });

  it("produces zero warnings for valid NPC rule references across fields", async () => {
    const root = await mkRefs({
      "states.json": rf("staggered", "prone"),
      "qualities.json": rf("keen"),
    });
    await writeNpc(root, "alpha", "guard.json", {
      ...npc("Guard"),
      abilities: [
        {
          name: "[[qualities:accurate]]",
          description: "Uses [[states:prone|Prone]]",
        },
      ],
      weapons: [
        {
          name: "Blade",
          skill: "melee",
          damage: 5,
          range: "engaged",
          qualities: [{ id: "keen", rating: 2 }],
        },
      ],
      equipment: ["Shield ([[qualities:accurate]])"],
      notes: { fr: "Applies [[STATES:STAGGERED]]", en: "[[states:prone]]" },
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
      talents: [{ id: "ghost", note: "[[states:bad1]] [[states:missing]]" }],
      abilities: [{ name: "A", description: "[[bogus:x]]" }],
      weapons: [
        { name: "[[states:nope]]", skill: "m", damage: 4, range: "long" },
      ],
      equipment: ["[[states:bad2]]"],
      notes: "Repeats [[STATES:Missing|Missing]]",
    });
    const d = await scanOk(root);
    const ids = [
      ...idWarn("unknownTalentId", "talents.0.id", "ghost"),
      ...idWarn("unknownSkillId", "weapons.0.skill", "m"),
    ];
    expect(d.npcs.map((n) => n.id)).toEqual(["alpha/guard"]);
    expect(d.warnings).toEqual([
      ...guardRef("unknownRule", "states:bad1"),
      ...guardRef("unknownRule", "states:missing"),
      ...guardRef("unknownRuleType", "bogus:x"),
      ...guardRef("unknownRule", "states:bad2"),
      ...ids,
    ]);
  });

  it("produces zero warnings for valid official and custom talent refs in NPCs", async () => {
    const text = { name: "T", description: "D" };
    const b = { tier: 1, activation: "passive", ranked: false, ...text };
    const t = (id: string) => ({ ...b, id });
    const hb = { entries: [t("iron-will")] };
    const root = await mkRules({ "hb.json": hb }, "common/talents");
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

  it("resolves Skill ids against Official plus Custom Skills", async () => {
    const root = await mkRefs();
    await writeNpc(root, "alpha", "guard.json", {
      ...npc("Guard"),
      skills: [
        { id: "athletics", rank: 2 },
        { id: "knowledge-limbes", rank: 1 },
      ],
      weapons: [
        { name: "Blade", skill: "melee-light", damage: 5, range: "short" },
      ],
    });
    expect((await scanOk(root)).warnings).toEqual([]);
    const empty = await makeTempDir();
    await writeNpc(empty, "alpha", "guard.json", {
      ...npc("Guard"),
      skills: [{ id: "vigilance", rank: 1 }],
    });
    expect((await scanOk(empty)).warnings).toEqual([]);
  });

  it("resolves a Custom quality cited by a weapon id and by rule markup", async () => {
    const root = await mkRules({ "qualities.json": rf("attraction") });
    await writeNpc(root, "alpha", "guard.json", {
      ...npc("Guard"),
      weapons: [
        {
          name: "Chains",
          skill: "melee-heavy",
          damage: 5,
          range: "engaged",
          qualities: [{ id: "ensnare", rating: 2 }, { id: "attraction" }],
        },
      ],
      notes: "Chains: [[qualities:attraction]]",
    });
    const d = await scanOk(root);
    expect([d.npcs.map((n) => n.id), d.warnings]).toEqual([
      ["alpha/guard"],
      [],
    ]);
  });

  it("warns on unknown Skill, talent and quality ids, and keeps the NPC", async () => {
    const root = await mkRefs();
    await writeNpc(root, "alpha", "guard.json", {
      ...npc("Guard"),
      skills: [
        { id: "melee", rank: 1 },
        { id: "ghost", rank: 2 },
      ],
      talents: [{ id: "grit", rank: 1 }, { id: "phantom" }],
      weapons: [
        {
          name: "Blade",
          skill: "nope",
          damage: 5,
          range: "short",
          qualities: [{ id: "keen", rating: 2 }, { id: "edgeless" }],
        },
      ],
    });
    const d = await scanOk(root);
    expect(d.npcs.map((n) => n.id)).toEqual(["alpha/guard"]);
    expect(d.warnings).toEqual([
      ...idWarn("unknownSkillId", "skills.1.id", "ghost"),
      ...idWarn("unknownTalentId", "talents.1.id", "phantom"),
      ...idWarn("unknownSkillId", "weapons.0.skill", "nope"),
      ...idWarn("unknownQualityId", "weapons.0.qualities.1.id", "edgeless"),
    ]);
  });

  it("warns on a ranked talent without rank and an unranked one with it", async () => {
    const root = await mkRefs();
    await writeNpc(root, "alpha", "guard.json", {
      ...npc("Guard"),
      talents: [{ id: "grit" }, { id: "tough", rank: 2 }, { id: "tough" }],
    });
    expect((await scanOk(root)).warnings).toEqual([
      ...idWarn("talentRankMissing", "talents.0.rank", "grit"),
      ...idWarn("talentRankNotAllowed", "talents.1.rank", "tough"),
    ]);
  });

  it("rejects an NPC in the old shape with warnings", async () => {
    const root = await mkRefs();
    await writeNpc(root, "alpha", "guard.json", {
      ...npc("Guard"),
      skills: [{ name: "Melee", rank: 1 }],
      talents: [{ name: "Grit", description: "D" }],
      weapons: [
        {
          name: "Blade [[qualities:accurate]]",
          skill: "Melee",
          damage: 4,
          range: "engaged",
          qualities: ["Accurate [[qualities:accurate]]"],
        },
      ],
      equipment: ["Shield"],
    });
    const d = await scanOk(root);
    expect(d.npcs).toEqual([]);
    expect(d.warnings.map((w) => w.path)).toEqual(
      Array(d.warnings.length).fill("worlds/alpha/npcs/guard.json"),
    );
    expect(d.warnings.map((w) => w.params.field)).toEqual(
      expect.arrayContaining([
        "skills.0.id",
        "talents.0.id",
        "weapons.0.qualities.0",
      ]),
    );
  });
});

describe("NPC portraits on GET /api/npcs", () => {
  const guard = (portrait: string) => ({ ...npc("Guard"), portrait });
  const portraitWarn = (code: string, params: object) =>
    warn("worlds/alpha/npcs/guard.json", code, {
      field: "portrait",
      ...params,
    });
  async function withImage(file: string) {
    const root = await makeTempDir();
    const path = join(root, "worlds", "alpha", "images", file);
    await mkdir(join(path, ".."), { recursive: true });
    await writeFile(path, "img");
    return root;
  }

  it("keeps an NPC whose portrait exists, without warning", async () => {
    const root = await withImage("pnj/Guard.PNG");
    await writeNpc(root, "alpha", "guard.json", guard("pnj/Guard.PNG"));
    const data = await scanOk(root);
    expect(data.npcs.map((n) => n.portrait)).toEqual(["pnj/Guard.PNG"]);
    expect(data.warnings).toEqual([]);
  });

  it("warns on a missing portrait file and keeps the NPC", async () => {
    const root = await withImage("pnj/other.png");
    await writeNpc(root, "alpha", "guard.json", guard("pnj/guard.png"));
    await writeNpc(root, "beta", "guard.json", guard("pnj/other.png"));
    const data = await scanOk(root);
    expect(data.npcs.map((n) => n.id)).toEqual(["alpha/guard", "beta/guard"]);
    expect(data.warnings).toEqual([
      ...portraitWarn("portraitFileMissing", { file: "pnj/guard.png" }),
      ...warn("worlds/beta/npcs/guard.json", "portraitFileMissing", {
        field: "portrait",
        file: "pnj/other.png",
      }),
    ]);
  });

  it("warns on a portrait that is not an image, even if the file exists", async () => {
    const root = await withImage("guard.svg");
    await writeNpc(root, "alpha", "guard.json", guard("guard.svg"));
    await writeNpc(root, "alpha", "mage.json", {
      ...npc("Mage"),
      portrait: "mage",
    });
    const data = await scanOk(root);
    expect(data.npcs).toHaveLength(2);
    expect(data.warnings).toEqual([
      ...portraitWarn("unsupportedPortraitType", { ext: ".svg" }),
      ...warn("worlds/alpha/npcs/mage.json", "unsupportedPortraitType", {
        field: "portrait",
        ext: "",
      }),
    ]);
  });

  it("warns on a portrait that links out of images/", async () => {
    const root = await withImage("pnj/keep.png");
    const outside = join(await makeTempDir(), "guard.png");
    await writeFile(outside, "img");
    await symlink(outside, join(root, "worlds/alpha/images/pnj/guard.png"));
    await writeNpc(root, "alpha", "guard.json", guard("pnj/guard.png"));
    const data = await scanOk(root);
    expect(data.npcs).toHaveLength(1);
    expect(data.warnings).toEqual(portraitWarn("unsafePortrait", {}));
  });
});
