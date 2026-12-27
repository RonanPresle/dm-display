import {
  OFFICIAL_TALENTS,
  talentSchema,
  type Talent,
  type ValidationWarning,
} from "@dm-display/shared";
import { readCatalogFile } from "../storage/catalog-file.ts";
import { TALENTS_FILE } from "../storage/layout.ts";
import { mergeOfficial, type CustomEntry } from "./merge-official.ts";

/**
 * Reads the Custom talents of `common/talents.json`; a missing file means
 * none. A talent reusing an Official id, or an id already used in the file,
 * is dropped with `duplicateTalentId`.
 */
export async function readCustomTalents(dataDir: string): Promise<{
  entries: CustomEntry<Talent>[];
  warnings: ValidationWarning[];
}> {
  const file = await readCatalogFile(dataDir, TALENTS_FILE, talentSchema);
  const custom = file.entries.map((e) => ({ ...e, path: TALENTS_FILE }));
  const merged = mergeOfficial(OFFICIAL_TALENTS, custom, "duplicateTalentId");
  return {
    entries: merged.entries,
    warnings: [...file.warnings, ...merged.warnings],
  };
}
