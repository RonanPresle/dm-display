import type { Dirent } from "node:fs";
import { lstat, readdir } from "node:fs/promises";
import { join } from "node:path";
import {
  OFFICIAL_TALENTS,
  talentSchema,
  type ApiRulesResponse,
  type ApiTalentsResponse,
  type Talent,
  type TalentRecord,
  type ValidationWarning,
} from "@dm-display/shared";
import { readCatalogFile } from "./catalog-file.ts";
import { cmp, isJsonFile as isJson } from "./dir-entries.ts";
import { errCode } from "./errors.ts";
import {
  openDataDir,
  TALENTS_DIR as TALENTS,
  type ScanResult,
} from "./layout.ts";
import { readRules, validateTalentRuleRefs } from "./rules-scanner.ts";
import { mergeOfficial, type CustomEntry } from "./merge-official.ts";
import { readSkills } from "./skills-scanner.ts";
import { fileWarning, warning } from "./warnings.ts";

const byTier = (a: TalentRecord, b: TalentRecord) =>
  a.tier - b.tier || cmp(a.id, b.id);

/**
 * The Custom talents of `common/talents/*.json`, sorted. Files are read in
 * name order; a talent reusing an Official id, or an earlier Custom id, is
 * dropped with `duplicateTalentId`. Subfolders are ignored.
 */
export async function scanCustomTalents(dataDir: string): Promise<{
  talents: TalentRecord[];
  warnings: ValidationWarning[];
  sources: Map<string, string>;
}> {
  const talents: TalentRecord[] = [];
  const warnings: ValidationWarning[] = [];
  const sources = new Map<string, string>();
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
  warnings.push(...merged.warnings);
  for (const { value, path } of merged.entries) {
    sources.set(value.id, path);
    talents.push({ ...value, isCustom: true });
  }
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
 * `GET /api/rules`: Official Rules plus the fixed rule files, or the DATA_DIR
 * error.
 */
export async function scanRules(
  dataDir: string | undefined,
): Promise<ScanResult<ApiRulesResponse>> {
  const open = await openDataDir(dataDir);
  if (!open.ok) return open;
  return { ok: true, data: await readRules(open.data) };
}
