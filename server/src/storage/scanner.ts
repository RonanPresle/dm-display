import type { Dirent } from "node:fs";
import { lstat, readdir } from "node:fs/promises";
import { extname, join } from "node:path";
import {
  IMAGE_TYPES,
  npcSchema,
  type NpcRecord,
  type ValidationWarning,
} from "@dm-display/shared";
import { cmp, isJsonFile as isNpcFile } from "./dir-entries.ts";
import { errCode } from "./errors.ts";
import { entryEtag } from "./etag.ts";
import {
  WORLDS,
  imageExists,
  npcsDir as npcsPathOf,
  scopeOf,
} from "./layout.ts";
import { readJsonFile } from "./json-file.ts";
import { fileWarning, schemaWarnings, warning } from "./warnings.ts";

/**
 * A portrait that is not an image, or not a file in the World's `images/`.
 * Non-fatal: the NPC still loads and shows its initials (as ADR 0004 does for
 * Illustrations).
 */
async function portraitWarnings(
  dataDir: string,
  world: string,
  path: string,
  portrait: string | undefined,
): Promise<ValidationWarning[]> {
  if (portrait === undefined) return [];
  const field = "portrait";
  const ext = extname(portrait).toLowerCase();
  if (!IMAGE_TYPES[ext])
    return [warning(path, "unsupportedPortraitType", { field, ext })];
  const image = await imageExists(dataDir, scopeOf(world), portrait);
  if (image.escapes) return [warning(path, "unsafePortrait", { field })];
  if (!image.found)
    return [warning(path, "portraitFileMissing", { field, file: portrait })];
  return [];
}

/**
 * The NPCs of `worlds/<world>/npcs/`, with the warnings of the files that
 * failed and of portraits that cannot be shown, and each NPC's ETag.
 */
export async function scanWorldNpcs(dataDir: string, world: string) {
  const npcs: NpcRecord[] = [];
  const warnings: ValidationWarning[] = [];
  const etags = new Map<NpcRecord, string>();
  const npcsDir = join(dataDir, WORLDS, world, "npcs");
  const npcsPath = npcsPathOf(world);
  let entries: Dirent[];
  try {
    if (!(await lstat(npcsDir)).isDirectory()) {
      warnings.push(warning(npcsPath, "notADirectory", {}));
      return { npcs, warnings, etags };
    }
    entries = await readdir(npcsDir, { withFileTypes: true });
  } catch (err) {
    if (errCode(err) !== "ENOENT") {
      warnings.push(fileWarning(npcsPath, err));
    }
    return { npcs, warnings, etags };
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
    const { portrait } = parsed.data;
    warnings.push(...(await portraitWarnings(dataDir, world, path, portrait)));
    const npc = {
      ...parsed.data,
      id: `${world}/${filename.slice(0, -5)}`,
      world,
      filename,
    };
    npcs.push(npc);
    etags.set(npc, entryEtag(rawJson));
  }
  return { npcs, warnings, etags };
}
