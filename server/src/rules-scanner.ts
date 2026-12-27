import type { Dirent } from "node:fs";
import { lstat, readdir } from "node:fs/promises";
import { join } from "node:path";
import {
  createReferenceResolver,
  markupTexts,
  npcTextFields,
  OFFICIAL_RULES,
  ruleEntrySchema,
  talentTextFields,
  type ApiRulesResponse,
  type NpcRecord,
  type RuleEntry,
  type SkillEntry,
  type TalentRecord,
  type UnresolvedReference,
  type ValidationWarning,
} from "@dm-display/shared";
import { readCatalogFile } from "./storage/catalog-file.ts";
import { cmp, isVisibleFile } from "./storage/dir-entries.ts";
import { errCode } from "./storage/errors.ts";
import { RULES_DIR as RULES } from "./storage/layout.ts";
import { mergeOfficial, type CustomEntry } from "./merge-official.ts";
import { fileWarning, warning } from "./storage/warnings.ts";

/** The only files `common/rules/` holds (#189), by lowercase stem. */
const RULE_FILES = ["states", "qualities"] as const;
const isFixedStem = (stem: string): stem is (typeof RULE_FILES)[number] =>
  RULE_FILES.some((f) => f === stem);

/** The Rules NPCs and talents can cite, by markup type. */
export type Rules = Pick<ApiRulesResponse, "states" | "qualities"> & {
  /** Official plus Custom Skills (#445): citable as `[[skills:<id>]]`. */
  skills: readonly SkillEntry[];
};

/** The Custom Rules of the fixed rule files, each with the file it comes from. */
export type CustomRules = {
  states: CustomEntry<RuleEntry>[];
  qualities: CustomEntry<RuleEntry>[];
  warnings: ValidationWarning[];
};

/**
 * Reads the Custom Rules of the two fixed rule files. A bad file empties
 * only its own block, a bad entry costs only itself; any other visible file,
 * JSON or not, is ignored with a warning. A Rule reusing an Official id, or
 * an earlier id of its file, is dropped with `duplicateRuleId`.
 */
export async function scanRulesDir(dataDir: string): Promise<CustomRules> {
  const r: CustomRules = { states: [], qualities: [], warnings: [] };
  const rulesDir = join(dataDir, RULES);
  let entries: Dirent[];
  try {
    if (!(await lstat(rulesDir)).isDirectory()) {
      r.warnings.push(warning(RULES, "notADirectory", {}));
      return r;
    }
    entries = await readdir(rulesDir, { withFileTypes: true });
  } catch (err) {
    if (errCode(err) !== "ENOENT") r.warnings.push(fileWarning(RULES, err));
    return r;
  }

  const seen = new Set<string>();
  const scanFile = async (filename: string) => {
    const path = `${RULES}/${filename}`;
    const stem = filename.toLowerCase().replace(/\.json$/, "");
    if (!filename.endsWith(".json") || !isFixedStem(stem))
      return r.warnings.push(warning(path, "unknownRulesFile", {}));
    if (seen.has(stem))
      return r.warnings.push(
        warning(path, "duplicateRuleType", { type: stem }),
      );
    seen.add(stem);
    const file = await readCatalogFile(dataDir, path, ruleEntrySchema);
    const custom = file.entries.map((e) => ({ ...e, path }));
    const merged = mergeOfficial(
      OFFICIAL_RULES[stem],
      custom,
      "duplicateRuleId",
    );
    r[stem].push(...merged.entries);
    r.warnings.push(...file.warnings, ...merged.warnings);
  };

  const names = entries.filter(isVisibleFile).map((e) => e.name);
  for (const filename of names.sort(cmp)) await scanFile(filename);
  return r;
}

/** The warning for a Reference that does not resolve. */
const refWarning = (path: string, { type, id, kind }: UnresolvedReference) => {
  const ref = `${type}:${id}`;
  if (kind === "unknownType") return warning(path, "unknownRuleType", { ref });
  const code = type === "talents" ? "unknownTalent" : "unknownRule";
  return warning(path, code, { ref });
};

/** The warnings of the distinct References of `texts` that do not resolve. */
const refWarnings = (
  rules: Rules,
  talents: readonly TalentRecord[],
): ((texts: string[], path: string) => ValidationWarning[]) => {
  const resolver = createReferenceResolver({ ...rules, talents });
  return (texts, path) =>
    resolver.unresolved(texts).map((r) => refWarning(path, r));
};

/** Each NPC's references to unknown Rules or talents, on `fileOf(npc)`. */
export function validateNpcRuleRefs(
  npcs: NpcRecord[],
  rules: Rules,
  talents: TalentRecord[],
  fileOf: (npc: NpcRecord) => string,
): ValidationWarning[] {
  const check = refWarnings(rules, talents);
  return npcs.flatMap((n) => check(markupTexts(npcTextFields(n)), fileOf(n)));
}

/**
 * Each Custom talent's references to unknown Rules or talents. A talent
 * with no file is Official: the shared integrity test checks those texts.
 */
export function validateTalentRuleRefs(
  talents: TalentRecord[],
  rules: Rules,
  fileOf: (talent: TalentRecord) => string | undefined,
): ValidationWarning[] {
  const check = refWarnings(rules, talents);
  return talents.flatMap((t) => {
    const path = fileOf(t);
    return path === undefined
      ? []
      : check(markupTexts(talentTextFields(t)), path);
  });
}
