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
    expect(r.criticalInjuries).toEqual([nick, dead]);
    expect(Object.keys(r.rules)).toEqual(["states"]);
    expect(r.warnings).toEqual([]);
  });

  it("rejects the whole table with a warning per invalid entry", async () => {
    const r = await scanRules({
      "critical-injuries.json": { entries: [nick, { ...dead, min: 7 }] },
      "states.json": states,
    });
    expect(r.criticalInjuries).toEqual([]);
    expect(Object.keys(r.rules)).toEqual(["states"]);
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
        params: { detail: expect.any(String) },
      },
    ]);
  });

  it("returns an empty table when the file is missing", async () => {
    const r = await scanRules({ "states.json": states });
    expect(r.criticalInjuries).toEqual([]);
    expect(r.warnings).toEqual([]);
  });
});
