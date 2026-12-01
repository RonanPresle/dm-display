import type { Dirent } from "node:fs";
import { lstat, readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import {
  npcSchema,
  type ApiDataResponse,
  type NpcRecord,
  type ValidationWarning,
} from "@dm-display/shared";
import {
  scanRulesDir,
  validateNpcRuleRefs,
  validateTalentRuleRefs,
} from "./rules-scanner.ts";
import { scanTalentsDir } from "./talents-scanner.ts";

export type ScanResult =
  { ok: true; data: ApiDataResponse } | { ok: false; error: string };

const compareNames = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const errMsg = (e: unknown) => (e instanceof Error ? e.message : String(e));
const isNpcFile = (e: Dirent) =>
  e.isFile() && !e.name.startsWith(".") && e.name.endsWith(".json");
const fmtIssue = (i: { path: PropertyKey[]; message: string }) =>
  i.path.length ? `${i.path.map(String).join(".")}: ${i.message}` : i.message;

async function hasScenarioFile(worldDir: string): Promise<boolean> {
  try {
    return (await lstat(join(worldDir, "scenario.md"))).isFile();
  } catch {
    return false;
  }
}

async function scanWorldNpcs(worldDir: string, world: string) {
  const npcs: NpcRecord[] = [];
  const warnings: ValidationWarning[] = [];
  const warn = (filename: string, message: string) =>
    warnings.push({ world, filename, message });
  const npcsDir = join(worldDir, "npcs");
  let entries: Dirent[];
  try {
    if (!(await lstat(npcsDir)).isDirectory()) {
      warn("npcs", "npcs is not a directory");
      return { npcs, warnings };
    }
    entries = await readdir(npcsDir, { withFileTypes: true });
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") {
      warn("npcs", `Read error: ${errMsg(err)}`);
    }
    return { npcs, warnings };
  }

  for (const filename of entries
    .filter(isNpcFile)
    .map((e) => e.name)
    .sort(compareNames)) {
    let rawJson: unknown;
    try {
      rawJson = JSON.parse(await readFile(join(npcsDir, filename), "utf8"));
    } catch (err) {
      const prefix = err instanceof SyntaxError ? "Invalid JSON" : "Read error";
      warn(filename, `${prefix}: ${errMsg(err)}`);
      continue;
    }
    const parsed = npcSchema.safeParse(rawJson);
    if (!parsed.success) {
      warn(filename, parsed.error.issues.map(fmtIssue).join("; "));
      continue;
    }
    npcs.push({
      ...parsed.data,
      id: `${world}/${filename.slice(0, -5)}`,
      world,
      filename,
    });
  }
  return { npcs, warnings };
}

export async function scanDataDir(
  dataDir: string | undefined,
): Promise<ScanResult> {
  const dir = dataDir?.trim();
  if (!dir) {
    return { ok: false, error: "DATA_DIR is not configured" };
  }

  let entries: Dirent[];
  try {
    const info = await stat(dir);
    if (!info.isDirectory()) {
      return { ok: false, error: `DATA_DIR is not a directory: ${dir}` };
    }
    entries = await readdir(dir, { withFileTypes: true });
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    const reason = code === "ENOENT" ? "does not exist" : "is not readable";
    return { ok: false, error: `DATA_DIR ${reason}: ${dir}` };
  }

  const isRules = (e: Dirent) => e.name.toLowerCase() === "rules";
  const isTalents = (e: Dirent) => e.name.toLowerCase() === "talents";
  const skip = (e: Dirent) =>
    e.name.startsWith(".") || isRules(e) || isTalents(e);
  const worldNames = entries
    .filter((e) => e.isDirectory() && !skip(e))
    .map((entry) => entry.name)
    .sort(compareNames);
  const rulesEntry = entries
    .filter(isRules)
    .map((e) => e.name)
    .sort(compareNames)[0];
  const talentsEntry = entries
    .filter(isTalents)
    .map((e) => e.name)
    .sort(compareNames)[0];
  const rulesPromise = scanRulesDir(dir, rulesEntry);
  const talentsPromise = scanTalentsDir(dir, talentsEntry);

  const scanned = await Promise.all(
    worldNames.map(async (name) => {
      const worldDir = join(dir, name);
      const [hasScenario, res] = await Promise.all([
        hasScenarioFile(worldDir),
        scanWorldNpcs(worldDir, name),
      ]);
      return { name, hasScenario, ...res };
    }),
  );
  const rulesRes = await rulesPromise;
  const talentsRes = await talentsPromise;
  const npcs = scanned.flatMap((w) => w.npcs);

  return {
    ok: true,
    data: {
      worlds: scanned.map(({ name, hasScenario }) => ({ name, hasScenario })),
      npcs,
      rules: rulesRes.rules,
      talents: talentsRes.talents,
      warnings: [
        ...scanned.flatMap((w) => w.warnings),
        ...rulesRes.warnings,
        ...talentsRes.warnings,
        ...validateNpcRuleRefs(npcs, rulesRes.rules, talentsRes.talents),
        ...validateTalentRuleRefs(
          talentsRes.talents,
          rulesRes.rules,
          talentsRes.sources,
        ),
      ],
    },
  };
}
