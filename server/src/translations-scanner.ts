import {
  ruleTranslatables,
  talentTranslatables,
  translationReport,
  type TranslationReport,
  type ValidationWarning,
} from "@dm-display/shared";
import {
  openDataDir,
  RULES_DIR,
  TALENTS_DIR,
  type ScanResult,
} from "./layout.ts";
import { scanRulesDir } from "./rules-scanner.ts";
import { scanTalentsDir } from "./talents-scanner.ts";

/**
 * The Translation coverage of DATA_DIR's free text. Files that fail
 * validation are left out; their warnings come back with the report.
 */
export async function scanTranslations(dataDir: string): Promise<{
  report: TranslationReport;
  warnings: ValidationWarning[];
}> {
  const [rules, talents] = await Promise.all([
    scanRulesDir(dataDir),
    scanTalentsDir(dataDir),
  ]);
  const fileOf = (id: string) => talents.sources.get(id) ?? TALENTS_DIR;
  const report = translationReport([
    ...talentTranslatables(talents.talents, fileOf),
    ...ruleTranslatables(rules, RULES_DIR),
  ]);
  return { report, warnings: [...talents.warnings, ...rules.warnings] };
}

/**
 * `GET /api/translations`: the report alone. Its warnings already come with
 * `/api/rules` and `/api/talents`.
 */
export async function scanTranslationReport(
  dataDir: string | undefined,
): Promise<ScanResult<TranslationReport>> {
  const open = await openDataDir(dataDir);
  if (!open.ok) return open;
  return { ok: true, data: (await scanTranslations(open.data)).report };
}
