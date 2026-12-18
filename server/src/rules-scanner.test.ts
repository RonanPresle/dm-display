import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { scanRulesDir } from "./rules-scanner.ts";

const tempDirs: string[] = [];
afterEach(async () => {
  await Promise.all(
    tempDirs.splice(0).map((d) => rm(d, { recursive: true, force: true })),
  );
});

async function scanRules(files: Record<string, unknown>) {
  const root = await mkdtemp(join(tmpdir(), "dm-display-rules-"));
  tempDirs.push(root);
  const dir = join(root, "common", "rules");
  await mkdir(dir, { recursive: true });
  for (const [f, v] of Object.entries(files))
    await writeFile(
      join(dir, f),
      typeof v === "string" ? v : JSON.stringify(v),
    );
  return scanRulesDir(root);
}

const PATH = "common/rules/critical-injuries.json";
const states = { entries: [{ id: "a", name: "A", description: "D" }] };
const nick = {
  min: 1,
  max: 5,
  name: "Minor Nick",
  description: "The target suffers 1 strain.",
  severity: "easy",
};
const dead = { min: 6, name: "Dead", description: "Dead." };

describe("critical injury table scan", () => {
  it("reads the table and does not treat it as a rule type", async () => {
    const r = await scanRules({
      "critical-injuries.json": { entries: [nick, dead] },
      "states.json": states,
    });
    expect(r).toEqual({
      states: states.entries,
      qualities: [],
      criticalInjuries: [nick, dead],
      warnings: [],
    });
  });

  it("rejects the whole table with a warning per invalid entry", async () => {
    const r = await scanRules({
      "critical-injuries.json": { entries: [nick, { ...dead, min: 7 }] },
      "states.json": states,
    });
    expect(r.criticalInjuries).toEqual([]);
    expect(r.states).toEqual(states.entries);
    expect(r.warnings).toEqual([
      {
        path: PATH,
        code: "criticalInjuryRangeGap",
        params: { field: "entries.1.min", expected: 6 },
      },
    ]);
  });

  it("warns on invalid JSON and keeps an empty table", async () => {
    const r = await scanRules({ "critical-injuries.json": "{" });
    expect(r.criticalInjuries).toEqual([]);
    expect(r.warnings).toEqual([
      {
        path: PATH,
        code: "invalidJson",
        params: { line: 1, column: 2 },
      },
    ]);
  });

  it("returns an empty table when the file is missing", async () => {
    const r = await scanRules({ "states.json": states });
    expect(r.criticalInjuries).toEqual([]);
    expect(r.warnings).toEqual([]);
  });
});

const rf = (...ids: string[]) => ({
  entries: ids.map((id) => ({ id, name: id, description: "D" })),
});
const w = (file: string, code: string, params: object = {}) => ({
  path: `common/rules/${file}`,
  code,
  params,
});

describe("fixed rule files", () => {
  it("reads states.json and qualities.json, ignoring a label", async () => {
    const r = await scanRules({
      "states.json": { label: "Mine", ...rf("prone") },
      "qualities.json": rf("pierce"),
    });
    expect(r).toEqual({
      states: rf("prone").entries,
      qualities: rf("pierce").entries,
      criticalInjuries: [],
      warnings: [],
    });
  });

  it("reads files that name their JSON Schema", async () => {
    const $schema = "../../schemas/rules.schema.json";
    const r = await scanRules({
      "states.json": { $schema, ...rf("prone") },
      "critical-injuries.json": { $schema, entries: [nick, dead] },
    });
    expect(r.warnings).toEqual([]);
    expect(r.states).toEqual(rf("prone").entries);
    expect(r.criticalInjuries).toEqual([nick, dead]);
  });

  it("ignores any other file with an unknown rules file warning", async () => {
    const r = await scanRules({
      "magic-effects.json": rf("a"),
      "bad name.json": rf("b"),
      "talents.json": rf("c"),
      "npcs.json": rf("e"),
      "illustrations.json": rf("f"),
      "states.json": rf("d"),
    });
    expect(r.states).toEqual(rf("d").entries);
    expect(r.qualities).toEqual([]);
    expect(r.warnings).toEqual([
      w("bad name.json", "unknownRulesFile"),
      w("illustrations.json", "unknownRulesFile"),
      w("magic-effects.json", "unknownRulesFile"),
      w("npcs.json", "unknownRulesFile"),
      w("talents.json", "unknownRulesFile"),
    ]);
  });

  it("warns on a non-JSON file too, skipping hidden ones", async () => {
    const r = await scanRules({
      "notes.txt": "hello",
      "states.yaml": "entries: []",
      ".DS_Store": "",
      "states.json": rf("d"),
    });
    expect(r.states).toEqual(rf("d").entries);
    expect(r.warnings).toEqual([
      w("notes.txt", "unknownRulesFile"),
      w("states.yaml", "unknownRulesFile"),
    ]);
  });

  it("empties only the block of a bad file", async () => {
    const r = await scanRules({
      "states.json": "{",
      "qualities.json": rf("a", "a"),
      "critical-injuries.json": { entries: [nick, dead] },
    });
    expect([r.states, r.qualities, r.criticalInjuries]).toEqual([
      [],
      [],
      [nick, dead],
    ]);
    expect(r.warnings).toEqual([
      w("qualities.json", "duplicateRuleId", {
        field: "entries.1.id",
        id: "a",
      }),
      w("states.json", "invalidJson", { line: 1, column: 2 }),
    ]);
  });

  it("keeps the first of case-colliding files", async () => {
    const r = await scanRules({
      "States.json": rf("1"),
      "states.json": rf("2"),
    });
    expect(r.states).toEqual(rf("1").entries);
    expect(r.warnings).toEqual([
      w("states.json", "duplicateRuleType", { type: "states" }),
    ]);
  });
});
