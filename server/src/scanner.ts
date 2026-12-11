import type { Dirent } from "node:fs";
import { lstat, readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import {
  npcSchema,
  type ApiDataResponse,
  type NpcRecord,
  type ValidationWarning,
} from "@dm-display/shared";
import { errCode } from "./errors.ts";
import { listWorlds, WORLDS } from "./layout.ts";
import {
  cmp,
  scanRulesDir,
  validateNpcRuleRefs,
  validateTalentRuleRefs,
} from "./rules-scanner.ts";
import { scanTalentsDir } from "./talents-scanner.ts";
import { fileWarning, schemaWarnings, warning } from "./warnings.ts";

export type ScanResult =
  { ok: true; data: ApiDataResponse } | { ok: false; error: string };

const isNpcFile = (e: Dirent) =>
  e.isFile() && !e.name.startsWith(".") && e.name.endsWith(".json");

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
  const npcsDir = join(worldDir, "npcs");
  const npcsPath = `${WORLDS}/${world}/npcs`;
  let entries: Dirent[];
  try {
    if (!(await lstat(npcsDir)).isDirectory()) {
      warnings.push(warning(npcsPath, "notADirectory", {}));
      return { npcs, warnings };
    }
    entries = await readdir(npcsDir, { withFileTypes: true });
  } catch (err) {
    if (errCode(err) !== "ENOENT") {
      warnings.push(fileWarning(npcsPath, err));
    }
    return { npcs, warnings };
  }

  for (const filename of entries
    .filter(isNpcFile)
    .map((e) => e.name)
    .sort(cmp)) {
    const path = `${npcsPath}/${filename}`;
    let rawJson: unknown;
    try {
      rawJson = JSON.parse(await readFile(join(npcsDir, filename), "utf8"));
    } catch (err) {
      warnings.push(fileWarning(path, err));
      continue;
    }
    const parsed = npcSchema.safeParse(rawJson);
    if (!parsed.success) {
      warnings.push(...schemaWarnings(path, parsed.error, []));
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
    const code = errCode(err);
    const reason = code === "ENOENT" ? "does not exist" : "is not readable";
    return { ok: false, error: `DATA_DIR ${reason}: ${dir}` };
  }

  const firstNamed = (name: string) =>
    entries
      .map((e) => e.name)
      .filter((n) => n.toLowerCase() === name)
      .sort(cmp)[0];
  const rulesPromise = scanRulesDir(dir, firstNamed("rules"));
  const talentsPromise = scanTalentsDir(dir, firstNamed("talents"));
  const worlds = await listWorlds(dir);
  const scanned = await Promise.all(
    worlds.names.map(async (name) => {
      const worldDir = join(dir, WORLDS, name);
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
        ...worlds.warnings,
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
