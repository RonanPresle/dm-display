import {
  OFFICIAL_SKILLS,
  skillEntrySchema,
  type ApiSkillsResponse,
  type SkillEntry,
  type ValidationWarning,
} from "@dm-display/shared";
import { readCatalogFile } from "./catalog-file.ts";
import { openDataDir, SKILLS_FILE, type ScanResult } from "./layout.ts";
import { warning } from "./warnings.ts";

/**
 * Reads the Custom Skills of `common/skills.json`; a missing file means none.
 * A Skill reusing an Official id, or an id already used in the file, is
 * dropped with `duplicateSkillId`.
 */
export async function readCustomSkills(
  dataDir: string,
): Promise<ApiSkillsResponse> {
  const file = await readCatalogFile(dataDir, SKILLS_FILE, skillEntrySchema);
  const skills: SkillEntry[] = [];
  const warnings: ValidationWarning[] = [...file.warnings];
  const seen = new Set<string>(OFFICIAL_SKILLS.map((s) => s.id));
  for (const { value, index } of file.entries) {
    if (seen.has(value.id)) {
      const params = { field: `entries.${index}.id`, id: value.id };
      warnings.push(warning(SKILLS_FILE, "duplicateSkillId", params));
    } else {
      seen.add(value.id);
      skills.push(value);
    }
  }
  return { skills, warnings };
}

/** Official Skills, then the Custom Skills of Common (ADR 0005). */
export async function readSkills(dataDir: string): Promise<ApiSkillsResponse> {
  const custom = await readCustomSkills(dataDir);
  return {
    skills: [...OFFICIAL_SKILLS, ...custom.skills],
    warnings: custom.warnings,
  };
}

/** `GET /api/skills`: Official Skills, then Custom ones from Common. */
export async function scanSkills(
  dataDir: string | undefined,
): Promise<ScanResult<ApiSkillsResponse>> {
  const open = await openDataDir(dataDir);
  if (!open.ok) return open;
  return { ok: true, data: await readSkills(open.data) };
}
