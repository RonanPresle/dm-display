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
import type { Content } from "./content.ts";
import type { MergedPart } from "./custom-catalog.ts";
import { RULES_DIR, SKILLS_FILE, TALENTS_FILE } from "../storage/layout.ts";

/** The items of `part` read from a file: the Custom ones. */
const customOf = <T>(part: MergedPart<T>, items: readonly T[]) =>
  items.filter((i) => part.fileOf(i) !== undefined);

/**
 * The Translation coverage of DATA_DIR's free text: Custom talents, Rules
 * and Skills, NPCs and Illustrations. Files that fail validation are left
 * out; their warnings come back with the report.
 */
export async function readTranslations(content: Content): Promise<{
  report: TranslationReport;
  warnings: ValidationWarning[];
}> {
  const [talents, rules, skills, npcs, illustrations] = await Promise.all([
    content.talents(),
    content.rules(),
    content.skills(),
    content.npcs(),
    content.illustrations(),
  ]);
  const report = translationReport([
    ...talentTranslatables(
      customOf(talents, talents.items),
      (t) => talents.fileOf(t) ?? TALENTS_FILE,
    ),
    ...ruleTranslatables(
      {
        states: customOf(rules, rules.states),
        qualities: customOf(rules, rules.qualities),
      },
      RULES_DIR,
    ),
    ...skillTranslatables(customOf(skills, skills.items), SKILLS_FILE),
    ...npcTranslatables(npcs.items, npcs.fileOf),
    ...illustrationTranslatables(
      illustrations.items.map((i) => ({
        ...i,
        catalog: illustrations.fileOf(i),
      })),
    ),
  ]);
  const warnings = [talents, rules, skills, npcs, illustrations].flatMap(
    (r) => r.warnings,
  );
  return { report, warnings };
}
