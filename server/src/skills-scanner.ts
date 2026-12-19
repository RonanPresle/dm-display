import { lstat } from "node:fs/promises";
import { join } from "node:path";
import {
  OFFICIAL_SKILLS,
  skillEntrySchema,
  skillFileShellSchema,
  type ApiSkillsResponse,
  type SkillEntry,
  type ValidationWarning,
} from "@dm-display/shared";
import { errCode } from "./errors.ts";
import { readJsonFile } from "./json-file.ts";
import { openDataDir, SKILLS_FILE, type ScanResult } from "./layout.ts";
import { fileWarning, schemaWarnings, warning } from "./warnings.ts";

/**
 * Reads the Custom Skills of `common/skills.json`; a missing file means none.
 * A Skill reusing an Official id, or an id already used in the file, is
 * dropped with `duplicateSkillId`.
 */
export async function readCustomSkills(
  dataDir: string,
): Promise<ApiSkillsResponse> {
  const path = join(dataDir, SKILLS_FILE);
  const fail = (...warnings: ValidationWarning[]) => ({
    skills: [],
    warnings,
  });
  let raw: unknown;
  try {
    if (!(await lstat(path)).isFile())
      return fail(warning(SKILLS_FILE, "notAFile", {}));
    raw = await readJsonFile(path);
  } catch (err) {
    return errCode(err) === "ENOENT"
      ? fail()
      : fail(fileWarning(SKILLS_FILE, err));
  }
  const file = skillFileShellSchema.safeParse(raw);
  if (!file.success)
    return fail(...schemaWarnings(SKILLS_FILE, file.error, []));
  const skills: SkillEntry[] = [];
  const warnings: ValidationWarning[] = [];
  const seen = new Set<string>(OFFICIAL_SKILLS.map((s) => s.id));
  for (const [i, item] of file.data.entries.entries()) {
    const p = skillEntrySchema.safeParse(item);
    if (!p.success)
      warnings.push(...schemaWarnings(SKILLS_FILE, p.error, ["entries", i]));
    else if (seen.has(p.data.id)) {
      const params = { field: `entries.${i}.id`, id: p.data.id };
      warnings.push(warning(SKILLS_FILE, "duplicateSkillId", params));
    } else {
      seen.add(p.data.id);
      skills.push(p.data);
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
