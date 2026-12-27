import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { RuleEntry } from "@dm-display/shared";
import { afterEach, describe, expect, it } from "vitest";
import { OFFICIAL_CRITICAL_INJURIES } from "@dm-display/shared";
import { openContent } from "./content.ts";

const tempDirs: string[] = [];
afterEach(async () => {
  await Promise.all(
    tempDirs.splice(0).map((d) => rm(d, { recursive: true, force: true })),
  );
});

/** The Custom Rules of `common/rules/` holding `files`, with the warnings. */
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
  const rules = await openContent(root).rules();
  const custom = (l: RuleEntry[]) =>
    l.filter((e) => rules.fileOf(e) !== undefined);
  return {
    states: custom(rules.states),
    qualities: custom(rules.qualities),
    warnings: rules.warnings,
  };
}

const states = { entries: [{ id: "a", name: "A", description: "D" }] };

describe("critical injury table scan", () => {
  it("never reads critical-injuries.json: unknown file warning, no Custom table", async () => {
    const r = await scanRules({
      "critical-injuries.json": {
        entries: [{ min: 1, name: "X", description: "Y" }],
      },
      "states.json": states,
    });
    expect(r).toEqual({
      states: states.entries,
      qualities: [],
      warnings: [
        {
          path: "common/rules/critical-injuries.json",
          code: "unknownRulesFile",
          params: {},
        },
      ],
    });
  });

  it("serves the Official table with no rules file at all", async () => {
    const root = await mkdtemp(join(tmpdir(), "dm-display-rules-"));
    tempDirs.push(root);
    const r = await openContent(root).rules();
    expect(r.criticalInjuries).toEqual(OFFICIAL_CRITICAL_INJURIES);
    expect(r.criticalInjuries.at(-1)).toMatchObject({ min: 151 });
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
      "qualities.json": rf("keen"),
    });
    expect(r).toEqual({
      states: rf("prone").entries,
      qualities: rf("keen").entries,
      warnings: [],
    });
  });

  it("reads files that name their JSON Schema", async () => {
    const $schema = "../../schemas/rules.schema.json";
    const r = await scanRules({
      "states.json": { $schema, ...rf("prone") },
    });
    expect(r.warnings).toEqual([]);
    expect(r.states).toEqual(rf("prone").entries);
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
      "qualities.json": rf("a"),
    });
    expect([r.states, r.qualities]).toEqual([[], rf("a").entries]);
    expect(r.warnings).toEqual([
      w("states.json", "invalidJson", { line: 1, column: 2 }),
    ]);
  });

  it("warns on a rule file that is a list, the old shape", async () => {
    const r = await scanRules({ "states.json": "[]" });
    expect(r.warnings).toEqual([w("states.json", "catalogFileIsArray")]);
  });

  it("drops a Rule reusing an Official id or an earlier id of its file", async () => {
    const r = await scanRules({
      "states.json": rf("a", "staggered", "a", "b"),
    });
    expect(r.states).toEqual(rf("a", "b").entries);
    expect(r.warnings).toEqual([
      w("states.json", "duplicateRuleId", {
        field: "entries.1.id",
        id: "staggered",
      }),
      w("states.json", "duplicateRuleId", { field: "entries.2.id", id: "a" }),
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
