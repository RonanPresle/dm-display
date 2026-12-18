import type { Dirent } from "node:fs";
import { lstat, readdir } from "node:fs/promises";
import { join } from "node:path";
import {
  OFFICIAL_TALENTS,
  talentFileShellSchema,
  talentSchema,
  type ApiRulesResponse,
  type ApiTalentsResponse,
  type TalentRecord,
  type ValidationWarning,
} from "@dm-display/shared";
import { cmp, isJsonFile as isJson } from "./dir-entries.ts";
import { errCode } from "./errors.ts";
import {
  openDataDir,
  TALENTS_DIR as TALENTS,
  type ScanResult,
} from "./layout.ts";
import {
  readRules,
  validateCriticalInjuryRuleRefs,
  validateTalentRuleRefs,
} from "./rules-scanner.ts";
import { readJsonFile } from "./json-file.ts";
import { readSkills } from "./skills-scanner.ts";
import { fileWarning, schemaWarnings, warning } from "./warnings.ts";

const byTier = (a: TalentRecord, b: TalentRecord) =>
  a.tier - b.tier || cmp(a.id, b.id);

/**
 * The Custom talents of `common/talents/*.json`, sorted. A talent reusing an
 * Official id, or an id already used by an earlier file, is dropped with
 * `duplicateTalentId`. Subfolders are ignored.
 */
export async function scanCustomTalents(dataDir: string): Promise<{
  talents: TalentRecord[];
  warnings: ValidationWarning[];
  sources: Map<string, string>;
}> {
  const talents: TalentRecord[] = [];
  const warnings: ValidationWarning[] = [];
  const sources = new Map<string, string>();
  const official = new Set<string>(OFFICIAL_TALENTS.map((t) => t.id));
  const dir = join(dataDir, TALENTS);
  let entries: Dirent[];
  try {
    if (!(await lstat(dir)).isDirectory()) {
      warnings.push(warning(TALENTS, "notADirectory", {}));
      return { talents, warnings, sources };
    }
    entries = await readdir(dir, { withFileTypes: true });
  } catch (err) {
    if (errCode(err) !== "ENOENT") warnings.push(fileWarning(TALENTS, err));
    return { talents, warnings, sources };
  }
  const scanFile = async (f: string) => {
    const wf = `${TALENTS}/${f}`;
    let raw: unknown;
    try {
      raw = await readJsonFile(join(dir, f));
    } catch (e) {
      return warnings.push(fileWarning(wf, e));
    }
    if (Array.isArray(raw))
      return warnings.push(warning(wf, "talentFileIsArray", {}));
    const file = talentFileShellSchema.safeParse(raw);
    if (!file.success)
      return warnings.push(...schemaWarnings(wf, file.error, []));
    for (const [i, item] of file.data.entries.entries()) {
      const p = talentSchema.safeParse(item);
      if (!p.success)
        warnings.push(...schemaWarnings(wf, p.error, ["entries", i]));
      else if (official.has(p.data.id) || sources.has(p.data.id))
        warnings.push(warning(wf, "duplicateTalentId", { id: p.data.id }));
      else {
        sources.set(p.data.id, wf);
        talents.push({ ...p.data, isCustom: true });
      }
    }
  };
  for (const f of entries
    .filter(isJson)
    .map((e) => e.name)
    .sort(cmp))
    await scanFile(f);
  talents.sort(byTier);
  return { talents, warnings, sources };
}

/**
 * Official talents merged with the Custom ones of Common (ADR 0005), sorted by
 * tier then id. `sources` and `warnings` concern the Custom files only.
 */
export async function scanTalentsDir(dataDir: string): Promise<{
  talents: TalentRecord[];
  warnings: ValidationWarning[];
  sources: Map<string, string>;
}> {
  const custom = await scanCustomTalents(dataDir);
  const official = OFFICIAL_TALENTS.map((t) => ({ ...t, isCustom: false }));
  return {
    ...custom,
    talents: [...official, ...custom.talents].sort(byTier),
  };
}

/**
 * `GET /api/talents`: every talent, warning on bad files and on references to
 * unknown Rules or talents. Rule file warnings belong to `/api/rules`.
 */
export async function scanTalents(
  dataDir: string | undefined,
): Promise<ScanResult<ApiTalentsResponse>> {
  const open = await openDataDir(dataDir);
  if (!open.ok) return open;
  const [scan, rules, skills] = await Promise.all([
    scanTalentsDir(open.data),
    readRules(open.data),
    readSkills(open.data),
  ]);
  const refs = validateTalentRuleRefs(
    scan.talents,
    { ...rules, skills: skills.skills },
    scan.sources,
  );
  return {
    ok: true,
    data: { talents: scan.talents, warnings: [...scan.warnings, ...refs] },
  };
}

/**
 * `GET /api/rules`: the fixed rule files, or the DATA_DIR error. Unknown
 * References in the critical injury texts are warnings too (#341).
 */
export async function scanRules(
  dataDir: string | undefined,
): Promise<ScanResult<ApiRulesResponse>> {
  const open = await openDataDir(dataDir);
  if (!open.ok) return open;
  const [rules, talents, skills] = await Promise.all([
    readRules(open.data),
    scanTalentsDir(open.data),
    readSkills(open.data),
  ]);
  rules.warnings.push(
    ...validateCriticalInjuryRuleRefs(
      { ...rules, skills: skills.skills },
      talents.talents,
    ),
  );
  return { ok: true, data: rules };
}
