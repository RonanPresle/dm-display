import type { Dirent } from "node:fs";
import { lstat, readdir } from "node:fs/promises";
import { join } from "node:path";
import {
  npcSchema,
  type ApiNpcsResponse,
  type NpcRecord,
  type ValidationWarning,
} from "@dm-display/shared";
import { cmp, isJsonFile as isNpcFile } from "./dir-entries.ts";
import { errCode } from "./errors.ts";
import {
  listWorlds,
  npcsDir as npcsPathOf,
  openDataDir,
  WORLDS,
  type ScanResult,
} from "./layout.ts";
import { scanRulesDir, validateNpcRuleRefs } from "./rules-scanner.ts";
import { scanTalentsDir } from "./talents-scanner.ts";
import { readJsonFile } from "./json-file.ts";
import { fileWarning, schemaWarnings, warning } from "./warnings.ts";

async function scanWorldNpcs(worldDir: string, world: string) {
  const npcs: NpcRecord[] = [];
  const warnings: ValidationWarning[] = [];
  const npcsDir = join(worldDir, "npcs");
  const npcsPath = npcsPathOf(world);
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
      rawJson = await readJsonFile(join(npcsDir, filename));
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
