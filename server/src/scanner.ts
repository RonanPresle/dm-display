import type { Dirent } from "node:fs";
import { lstat, readdir } from "node:fs/promises";
import { join } from "node:path";
import {
  npcSchema,
  type NpcRecord,
  type ValidationWarning,
} from "@dm-display/shared";
import { cmp, isJsonFile as isNpcFile } from "./dir-entries.ts";
import { errCode } from "./errors.ts";
import { npcsDir as npcsPathOf } from "./layout.ts";
import { readJsonFile } from "./json-file.ts";
import { fileWarning, schemaWarnings, warning } from "./warnings.ts";

/** The NPCs of `worldDir/npcs/`, with the warnings of the files that failed. */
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
