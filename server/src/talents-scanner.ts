import type { Dirent } from "node:fs";
import { lstat, readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import {
  talentSchema,
  type ApiTalentsResponse,
  type TalentRecord,
  type ValidationWarning,
} from "@dm-display/shared";
import { errCode } from "./errors.ts";
import { openDataDir, type ScanResult } from "./layout.ts";
import {
  cmp,
  isRuleFile as isJson,
  scanRulesDir,
  validateTalentRuleRefs,
} from "./rules-scanner.ts";
import { fileWarning, schemaWarnings, warning } from "./warnings.ts";

/** Talent files live in `common/talents/`, relative to DATA_DIR (ADR 0002). */
const TALENTS = "common/talents";

export async function scanTalentsDir(dataDir: string): Promise<{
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
  // `relDir` is the folder relative to DATA_DIR, for warnings and sources.
  const scanFile = async (fileDir: string, relDir: string, f: string) => {
    const wf = `${relDir}/${f}`;
    let raw: unknown;
    try {
      raw = JSON.parse(await readFile(join(fileDir, f), "utf8"));
    } catch (e) {
      return warnings.push(fileWarning(wf, e));
    }
    if (!Array.isArray(raw))
      return warnings.push(warning(wf, "expectedArray", {}));
    const isCustom = relDir !== TALENTS;
    for (const [i, item] of raw.entries()) {
      const p = talentSchema.safeParse(item);
      if (!p.success) warnings.push(...schemaWarnings(wf, p.error, [i]));
      else if (sources.has(p.data.id))
        warnings.push(warning(wf, "duplicateTalentId", { id: p.data.id }));
      else {
        sources.set(p.data.id, wf);
        talents.push({ ...p.data, isCustom });
      }
    }
  };
  const names = entries.filter(isJson).map((e) => e.name);
  for (const f of names.sort(cmp)) await scanFile(dir, TALENTS, f);
  const custom = entries
    .filter((e) => e.name.toLowerCase() === "custom")
    .map((e) => e.name)
    .sort(cmp)[0];
  if (custom) {
    const cDir = join(dir, custom);
    const cRel = `${TALENTS}/${custom}`;
    try {
      if (!(await lstat(cDir)).isDirectory()) {
        warnings.push(warning(cRel, "notADirectory", {}));
      } else {
        const cEntries = await readdir(cDir, { withFileTypes: true });
        for (const f of cEntries
          .filter(isJson)
          .map((e) => e.name)
          .sort(cmp))
          await scanFile(cDir, cRel, f);
      }
    } catch (err) {
      if (errCode(err) !== "ENOENT") warnings.push(fileWarning(cRel, err));
    }
  }
  talents.sort((a, b) => a.tier - b.tier || cmp(a.id, b.id));
  return { talents, warnings, sources };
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
  const [scan, rules] = await Promise.all([
    scanTalentsDir(open.data),
    scanRulesDir(open.data),
  ]);
  const refs = validateTalentRuleRefs(scan.talents, rules, scan.sources);
  return {
    ok: true,
    data: { talents: scan.talents, warnings: [...scan.warnings, ...refs] },
  };
}
