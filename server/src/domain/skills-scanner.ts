import {
  OFFICIAL_SKILLS,
  skillEntrySchema,
  type SkillEntry,
  type ValidationWarning,
} from "@dm-display/shared";
import { readCatalogFile } from "../storage/catalog-file.ts";
import { SKILLS_FILE } from "../storage/layout.ts";
import { mergeOfficial, type CustomEntry } from "./merge-official.ts";

/**
 * Reads the Custom Skills of `common/skills.json`; a missing file means none.
 * A Skill reusing an Official id, or an id already used in the file, is
 * dropped with `duplicateSkillId`.
 */
export async function readCustomSkills(dataDir: string): Promise<{
  entries: CustomEntry<SkillEntry>[];
  warnings: ValidationWarning[];
}> {
  const file = await readCatalogFile(dataDir, SKILLS_FILE, skillEntrySchema);
  const custom = file.entries.map((e) => ({ ...e, path: SKILLS_FILE }));
  const merged = mergeOfficial(OFFICIAL_SKILLS, custom, "duplicateSkillId");
  return {
    entries: merged.entries,
    warnings: [...file.warnings, ...merged.warnings],
  };
}
