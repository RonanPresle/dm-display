import type { Dirent } from "node:fs";
import { lstat, readdir } from "node:fs/promises";
import { join } from "node:path";
import {
  OFFICIAL_TALENTS,
  talentSchema,
  type Talent,
  type ValidationWarning,
} from "@dm-display/shared";
import { readCatalogFile } from "./catalog-file.ts";
import { cmp, isJsonFile as isJson } from "./dir-entries.ts";
import { errCode } from "./errors.ts";
import { TALENTS_DIR as TALENTS } from "./layout.ts";
import { mergeOfficial, type CustomEntry } from "./merge-official.ts";
import { fileWarning, warning } from "./warnings.ts";

type CustomTalents = {
  entries: CustomEntry<Talent>[];
  warnings: ValidationWarning[];
};

/**
 * The Custom talents of `common/talents/*.json`. Files are read in name
 * order; a talent reusing an Official id, or an earlier Custom id, is
 * dropped with `duplicateTalentId`. Subfolders are ignored.
 */
export async function scanCustomTalents(
  dataDir: string,
): Promise<CustomTalents> {
  const warnings: ValidationWarning[] = [];
  const dir = join(dataDir, TALENTS);
  let entries: Dirent[];
  try {
    if (!(await lstat(dir)).isDirectory())
      return { entries: [], warnings: [warning(TALENTS, "notADirectory", {})] };
    entries = await readdir(dir, { withFileTypes: true });
  } catch (err) {
    if (errCode(err) !== "ENOENT") warnings.push(fileWarning(TALENTS, err));
    return { entries: [], warnings };
  }
  for (const e of entries.filter((e) => e.isDirectory()))
    warnings.push(
      warning(`${TALENTS}/${e.name}`, "talentSubfolderIgnored", {}),
    );
  const custom: CustomEntry<Talent>[] = [];
  const files = entries.filter(isJson).map((e) => `${TALENTS}/${e.name}`);
  for (const path of files.sort(cmp)) {
    const file = await readCatalogFile(dataDir, path, talentSchema);
    warnings.push(...file.warnings);
    custom.push(...file.entries.map((e) => ({ ...e, path })));
  }
  const merged = mergeOfficial(OFFICIAL_TALENTS, custom, "duplicateTalentId");
  return {
    entries: merged.entries,
    warnings: [...warnings, ...merged.warnings],
  };
}
