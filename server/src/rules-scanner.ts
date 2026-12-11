import type { Dirent } from "node:fs";
import { lstat, readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import {
  extractNpcRuleRefs,
  extractTalentRuleRefs,
  formatDefaultRuleLabel,
  ruleFileSchema,
  ruleTypeSchema,
  type NpcRecord,
  type RuleReference,
  type SharedRules,
  type TalentRecord,
  type ValidationWarning,
} from "@dm-display/shared";
import { errCode } from "./errors.ts";
import { fileWarning, schemaWarnings, warning } from "./warnings.ts";

/** Rule files live in `common/rules/`, relative to DATA_DIR (ADR 0002). */
const RULES = "common/rules";
const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const isRuleFile = (e: Dirent) =>
  e.isFile() && !e.name.startsWith(".") && e.name.endsWith(".json");
export { cmp, isRuleFile };

export async function scanRulesDir(
  dataDir: string,
): Promise<{ rules: SharedRules; warnings: ValidationWarning[] }> {
  const rules: SharedRules = {};
  const warnings: ValidationWarning[] = [];
  const rulesDir = join(dataDir, RULES);
  let entries: Dirent[];
  try {
    if (!(await lstat(rulesDir)).isDirectory()) {
      warnings.push(warning(RULES, "notADirectory", {}));
      return { rules, warnings };
    }
    entries = await readdir(rulesDir, { withFileTypes: true });
  } catch (err) {
    if (errCode(err) !== "ENOENT") warnings.push(fileWarning(RULES, err));
    return { rules, warnings };
  }

  const scanFile = async (filename: string) => {
    const path = `${RULES}/${filename}`;
    const stem = filename.slice(0, -5);
    const typeRes = ruleTypeSchema.safeParse(stem);
    if (!typeRes.success)
      return warnings.push(warning(path, "invalidRuleType", { type: stem }));
    const type = typeRes.data;
    if (type === "talents")
      return warnings.push(warning(path, "reservedRuleType", { type }));
    if (Object.hasOwn(rules, type))
      return warnings.push(warning(path, "duplicateRuleType", { type }));
    let raw: unknown;
    try {
      raw = JSON.parse(await readFile(join(rulesDir, filename), "utf8"));
    } catch (err) {
      return warnings.push(fileWarning(path, err));
    }
    const parsed = ruleFileSchema.safeParse(raw);
    if (!parsed.success)
      return warnings.push(...schemaWarnings(path, parsed.error, []));
    const label = parsed.data.label ?? formatDefaultRuleLabel(type);
    rules[type] = { type, label, entries: parsed.data.entries };
  };

  const names = entries.filter(isRuleFile).map((e) => e.name);
  for (const filename of names.sort(cmp)) await scanFile(filename);
  return { rules, warnings };
}

const buildRefLookup = (rules: SharedRules, talents: TalentRecord[] = []) => {
  const lookup = new Map<string, Set<string>>(
    Object.entries(rules).map(([type, cat]) => [
      type,
      new Set(cat.entries.map((e) => e.id)),
    ]),
  );
  lookup.set("talents", new Set(talents.map((t) => t.id)));
  return lookup;
};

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
  rules: SharedRules,
  talents: TalentRecord[] = [],
): ValidationWarning[] {
  const lu = buildRefLookup(rules, talents);
  return npcs.flatMap((n) =>
    checkRefs(
      extractNpcRuleRefs(n),
      lu,
      `worlds/${n.world}/npcs/${n.filename}`,
    ),
  );
}

export function validateTalentRuleRefs(
  talents: TalentRecord[],
  rules: SharedRules,
  sources?: ReadonlyMap<string, string>,
): ValidationWarning[] {
  const lu = buildRefLookup(rules, talents);
  return talents.flatMap((t) => {
    const path = sources?.get(t.id) ?? "common/talents";
    return checkRefs(extractTalentRuleRefs(t), lu, path);
  });
}
