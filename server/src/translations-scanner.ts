import {
  illustrationTranslatables,
  npcTranslatables,
  ruleTranslatables,
  skillTranslatables,
  talentTranslatables,
  translationReport,
  type TranslationReport,
  type ValidationWarning,
} from "@dm-display/shared";
import {
  openDataDir,
  illustrationsCatalog,
  npcsDir,
  RULES_DIR,
  SKILLS_FILE,
  TALENTS_DIR,
  type ScanResult,
} from "./layout.ts";
import { readIllustrations } from "./illustrations-scanner.ts";
import { scanAllNpcs } from "./scanner.ts";
import { scanRulesDir } from "./rules-scanner.ts";
import { readCustomSkills } from "./skills-scanner.ts";
import { scanCustomTalents } from "./talents-scanner.ts";

/**
 * The Translation coverage of DATA_DIR's free text. Files that fail
 * validation are left out; their warnings come back with the report.
 */
export async function scanTranslations(dataDir: string): Promise<{
  report: TranslationReport;
  warnings: ValidationWarning[];
}> {
  const [rules, talents, skills, npcs, illustrations] = await Promise.all([
    scanRulesDir(dataDir),
    scanCustomTalents(dataDir),
    readCustomSkills(dataDir),
    scanAllNpcs(dataDir),
    readIllustrations(dataDir),
  ]);
  const fileOf = (id: string) => talents.sources.get(id) ?? TALENTS_DIR;
  const report = translationReport([
    ...talentTranslatables(talents.talents, fileOf),
    ...ruleTranslatables(rules, RULES_DIR),
    ...skillTranslatables(skills.skills, SKILLS_FILE),
    ...npcTranslatables(npcs.npcs, (n) => `${npcsDir(n.world)}/${n.filename}`),
    ...illustrationTranslatables(
      illustrations.illustrations.map((i) => ({
        ...i,
        catalog: illustrationsCatalog(i.world),
      })),
    ),
  ]);
  const warnings = [talents, rules, skills, npcs, illustrations].flatMap(
    (r) => r.warnings,
  );
  return { report, warnings };
}

/**
 * `GET /api/translations`: the report alone. Its warnings already come with
 * `/api/rules`, `/api/talents` and `/api/skills`.
 */
export async function scanTranslationReport(
  dataDir: string | undefined,
): Promise<ScanResult<TranslationReport>> {
  const open = await openDataDir(dataDir);
  if (!open.ok) return open;
  return { ok: true, data: (await scanTranslations(open.data)).report };
}
