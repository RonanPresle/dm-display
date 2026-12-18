import type { Dirent } from "node:fs";
import { lstat, readdir } from "node:fs/promises";
import { join } from "node:path";
import {
  criticalInjuryTableSchema,
  bothTexts,
  extractNpcRuleRefs,
  extractRuleRefs,
  extractTalentRuleRefs,
  OFFICIAL_RULES,
  ruleFileSchema,
  type ApiRulesResponse,
  type NpcRecord,
  type RuleReference,
  type TalentRecord,
  type ValidationWarning,
} from "@dm-display/shared";
import { cmp, isVisibleFile } from "./dir-entries.ts";
import { errCode } from "./errors.ts";
import { npcsDir, RULES_DIR as RULES, TALENTS_DIR } from "./layout.ts";
import { readJsonFile } from "./json-file.ts";
import { fileWarning, schemaWarnings, warning } from "./warnings.ts";

/** The only files `common/rules/` holds (#189), by lowercase stem. */
const RULE_FILES = ["states", "qualities", "critical-injuries"] as const;
const isFixedStem = (stem: string): stem is (typeof RULE_FILES)[number] =>
  RULE_FILES.some((f) => f === stem);

/** The Rules NPCs and talents can cite, by markup type. */
export type Rules = Pick<ApiRulesResponse, "states" | "qualities"> & {
  /** Official plus Custom Skills (#445): citable as `[[skills:<id>]]`. */
  skills: readonly { id: string }[];
};

/**
 * Reads the Custom Rules of the three fixed rule files. A bad file empties
 * only its own block; any other visible file, JSON or not, is ignored with a
 * warning. A Rule reusing an Official id is dropped with `duplicateRuleId`.
 */
export async function scanRulesDir(dataDir: string): Promise<ApiRulesResponse> {
  const r: ApiRulesResponse = {
    states: [],
    qualities: [],
    criticalInjuries: [],
    warnings: [],
  };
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
    let raw: unknown;
    try {
      raw = await readJsonFile(join(rulesDir, filename));
    } catch (err) {
      return r.warnings.push(fileWarning(path, err));
    }
    if (stem === "critical-injuries") {
      const table = criticalInjuryTableSchema.safeParse(raw);
      if (table.success) r.criticalInjuries = table.data.entries;
      else r.warnings.push(...schemaWarnings(path, table.error, []));
      return;
    }
    const file = ruleFileSchema.safeParse(raw);
    if (!file.success)
      return r.warnings.push(...schemaWarnings(path, file.error, []));
    const official = new Set(OFFICIAL_RULES[stem].map((e) => e.id));
    file.data.entries.forEach((e, i) => {
      if (!official.has(e.id)) return r[stem].push(e);
      const params = { field: `entries.${i}.id`, id: e.id };
      r.warnings.push(warning(path, "duplicateRuleId", params));
    });
  };

  const names = entries.filter(isVisibleFile).map((e) => e.name);
  for (const filename of names.sort(cmp)) await scanFile(filename);
  return r;
}

/** Official Rules, then the Custom ones of Common (ADR 0005). */
export async function readRules(dataDir: string): Promise<ApiRulesResponse> {
  const custom = await scanRulesDir(dataDir);
  return {
    ...custom,
    states: [...OFFICIAL_RULES.states, ...custom.states],
    qualities: [...OFFICIAL_RULES.qualities, ...custom.qualities],
  };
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

export function validateNpcRuleRefs(
  npcs: NpcRecord[],
  rules: Rules,
  talents: TalentRecord[],
): ValidationWarning[] {
  const lu = buildRefLookup(rules, talents);
  return npcs.flatMap((n) =>
    checkRefs(extractNpcRuleRefs(n), lu, `${npcsDir(n.world)}/${n.filename}`),
  );
}

/** References in the critical injury table's texts (#341), both Languages. */
export function validateCriticalInjuryRuleRefs(
  rules: Rules & Pick<ApiRulesResponse, "criticalInjuries">,
  talents: TalentRecord[],
): ValidationWarning[] {
  const refs = rules.criticalInjuries.flatMap(({ name, description }) =>
    [name, description].flatMap((t) => bothTexts(t).flatMap(extractRuleRefs)),
  );
  return checkRefs(
    refs,
    buildRefLookup(rules, talents),
    `${RULES}/critical-injuries.json`,
  );
}

export function validateTalentRuleRefs(
  talents: TalentRecord[],
  rules: Rules,
  sources: ReadonlyMap<string, string>,
): ValidationWarning[] {
  const lu = buildRefLookup(rules, talents);
  // Official texts are checked by the shared integrity test.
  return talents
    .filter((t) => t.isCustom)
    .flatMap((t) => {
      const path = sources.get(t.id) ?? TALENTS_DIR;
      return checkRefs(extractTalentRuleRefs(t), lu, path);
    });
}
