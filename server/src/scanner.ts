import type { Dirent } from "node:fs";
import { lstat, readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import {
  formatDefaultRuleLabel,
  npcSchema,
  type ApiDataResponse,
  type ApiNpcsResponse,
  type SharedRules,
  type NpcRecord,
  type ValidationWarning,
} from "@dm-display/shared";
import { errCode } from "./errors.ts";
import { listWorlds, openDataDir, WORLDS, type ScanResult } from "./layout.ts";
import {
  cmp,
  scanRulesDir,
  type Rules,
  validateNpcRuleRefs,
} from "./rules-scanner.ts";
import { scanTalentsDir } from "./talents-scanner.ts";
import { fileWarning, schemaWarnings, warning } from "./warnings.ts";
import { hasScenarioFile } from "./worlds-scanner.ts";

const isNpcFile = (e: Dirent) =>
  e.isFile() && !e.name.startsWith(".") && e.name.endsWith(".json");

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

/** `/api/data` still serves rules by type until it is removed (#287). */
const toSharedRules = (rules: Rules): SharedRules =>
  Object.fromEntries(
    (["states", "qualities"] as const)
      .filter((type) => rules[type].length > 0)
      .map((type) => [
        type,
        { type, label: formatDefaultRuleLabel(type), entries: rules[type] },
      ]),
  );

export async function scanDataDir(
  dataDir: string | undefined,
): Promise<ScanResult<ApiDataResponse>> {
  const open = await openDataDir(dataDir);
  if (!open.ok) return open;
  const dir = open.data;
  const rulesPromise = scanRulesDir(dir);
  const talentsPromise = scanTalentsDir(dir);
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

  return {
    ok: true,
    data: {
      worlds: scanned.map(({ name, hasScenario }) => ({ name, hasScenario })),
      npcs: scanned.flatMap((w) => w.npcs),
      rules: toSharedRules(rulesRes),
      talents: talentsRes.talents,
      // NPC warnings come from /api/npcs; the web no longer reads /api/data.
      warnings: [],
    },
  };
}

/**
 * `GET /api/npcs`: every World's NPCs, warning on bad files and on references
 * to unknown Rules or talents. Rule and talent file warnings belong to their
 * own endpoints.
 */
export async function scanNpcs(
  dataDir: string | undefined,
): Promise<ScanResult<ApiNpcsResponse>> {
  const open = await openDataDir(dataDir);
  if (!open.ok) return open;
  const dir = open.data;
  const [worlds, rules, talents] = await Promise.all([
    listWorlds(dir),
    scanRulesDir(dir),
    scanTalentsDir(dir),
  ]);
  const scanned = await Promise.all(
    worlds.names.map((name) => scanWorldNpcs(join(dir, WORLDS, name), name)),
  );
  const npcs = scanned.flatMap((w) => w.npcs);
  const refs = validateNpcRuleRefs(npcs, rules, talents.talents);
  return {
    ok: true,
    data: { npcs, warnings: [...scanned.flatMap((w) => w.warnings), ...refs] },
  };
}
