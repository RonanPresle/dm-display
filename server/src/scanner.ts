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
import { validateNpcIds } from "./npc-refs.ts";
import { scanRulesDir, validateNpcRuleRefs } from "./rules-scanner.ts";
import { readSkills } from "./skills-scanner.ts";
import { scanTalentsDir } from "./talents-scanner.ts";
import { readJsonFile } from "./json-file.ts";
import { fileWarning, schemaWarnings, warning } from "./warnings.ts";

export async function scanWorldNpcs(worldDir: string, world: string) {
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

/** Every World's NPCs, with the warnings of the files that failed. */
export async function scanAllNpcs(dir: string) {
  const worlds = await listWorlds(dir);
  const scanned = await Promise.all(
    worlds.names.map((name) => scanWorldNpcs(join(dir, WORLDS, name), name)),
  );
  return {
    npcs: scanned.flatMap((w) => w.npcs),
    warnings: scanned.flatMap((w) => w.warnings),
  };
}

/**
 * `GET /api/npcs`: every World's NPCs, warning on bad files and on references
 * to unknown Rules, talents, Skills or qualities. Rule, talent and Skill file
 * warnings belong to their own endpoints.
 */
export async function scanNpcs(
  dataDir: string | undefined,
): Promise<ScanResult<ApiNpcsResponse>> {
  const open = await openDataDir(dataDir);
  if (!open.ok) return open;
  const dir = open.data;
  const [{ npcs, warnings }, rules, talents, skills] = await Promise.all([
    scanAllNpcs(dir),
    scanRulesDir(dir),
    scanTalentsDir(dir),
    readSkills(dir),
  ]);
  const refs = validateNpcRuleRefs(
    npcs,
    { ...rules, skills: skills.skills },
    talents.talents,
  );
  const ids = validateNpcIds(npcs, {
    skills: skills.skills,
    talents: talents.talents,
    qualities: rules.qualities,
  });
  return {
    ok: true,
    data: { npcs, warnings: [...warnings, ...refs, ...ids] },
  };
}
