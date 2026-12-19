import type { Dirent } from "node:fs";
import { lstat, readdir } from "node:fs/promises";
import { join } from "node:path";
import {
  extractNpcRuleRefs,
  extractTalentRuleRefs,
  OFFICIAL_RULES,
  ruleEntrySchema,
  type ApiRulesResponse,
  type NpcRecord,
  type RuleEntry,
  type RuleReference,
  type TalentRecord,
  type ValidationWarning,
} from "@dm-display/shared";
import { readCatalogFile } from "./catalog-file.ts";
import { cmp, isVisibleFile } from "./dir-entries.ts";
import { errCode } from "./errors.ts";
import { RULES_DIR as RULES } from "./layout.ts";
import { mergeOfficial, type CustomEntry } from "./merge-official.ts";
import { fileWarning, warning } from "./warnings.ts";

/** The only files `common/rules/` holds (#189), by lowercase stem. */
const RULE_FILES = ["states", "qualities"] as const;
const isFixedStem = (stem: string): stem is (typeof RULE_FILES)[number] =>
  RULE_FILES.some((f) => f === stem);

/** The Rules NPCs and talents can cite, by markup type. */
export type Rules = Pick<ApiRulesResponse, "states" | "qualities"> & {
  /** Official plus Custom Skills (#445): citable as `[[skills:<id>]]`. */
  skills: readonly { id: string }[];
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

const idSet = (entries: readonly { id: string }[]) =>
  new Set(entries.map((e) => e.id));
/** The markup types are a fixed set: `states`, `qualities`, `skills`, `talents` (#189, #445). */
const buildRefLookup = (rules: Rules, talents: TalentRecord[]) =>
  new Map<string, Set<string>>([
    ["states", idSet(rules.states)],
    ["qualities", idSet(rules.qualities)],
    ["skills", idSet(rules.skills)],
    ["talents", idSet(talents)],
  ]);

const checkRefs = (
  refs: RuleReference[],
  lu: Map<string, Set<string>>,
  path: string,
): ValidationWarning[] => {
  const seen = new Set<string>();
  return refs.flatMap(({ type, id }) => {
    const k = `${type}:${id}`;
    if (seen.has(k)) return [];
    seen.add(k);
    const ids = lu.get(type);
    if (!ids) return [warning(path, "unknownRuleType", { ref: k })];
    if (ids.has(id)) return [];
    const code = type === "talents" ? "unknownTalent" : "unknownRule";
    return [warning(path, code, { ref: k })];
  });
};

/** Each NPC's references to unknown Rules or talents, on `fileOf(npc)`. */
export function validateNpcRuleRefs(
  npcs: NpcRecord[],
  rules: Rules,
  talents: TalentRecord[],
  fileOf: (npc: NpcRecord) => string,
): ValidationWarning[] {
  const lu = buildRefLookup(rules, talents);
  return npcs.flatMap((n) => checkRefs(extractNpcRuleRefs(n), lu, fileOf(n)));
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
  const lu = buildRefLookup(rules, talents);
  return talents.flatMap((t) => {
    const path = fileOf(t);
    return path === undefined
      ? []
      : checkRefs(extractTalentRuleRefs(t), lu, path);
  });
}
