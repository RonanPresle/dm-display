import type { Dirent } from "node:fs";
import { lstat, readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import {
  criticalInjuryTableSchema,
  extractNpcRuleRefs,
  extractTalentRuleRefs,
  ruleFileSchema,
  type ApiRulesResponse,
  type NpcRecord,
  type RuleReference,
  type TalentRecord,
  type ValidationWarning,
} from "@dm-display/shared";
import { errCode } from "./errors.ts";
import { openDataDir, type ScanResult } from "./layout.ts";
import { fileWarning, schemaWarnings, warning } from "./warnings.ts";

/** Rule files live in `common/rules/`, relative to DATA_DIR (ADR 0002). */
const RULES = "common/rules";
/** The only files `common/rules/` holds (#189), by lowercase stem. */
const RULE_FILES = ["states", "qualities", "critical-injuries"] as const;
const isFixedStem = (stem: string): stem is (typeof RULE_FILES)[number] =>
  RULE_FILES.some((f) => f === stem);
const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const isRuleFile = (e: Dirent) =>
  e.isFile() && !e.name.startsWith(".") && e.name.endsWith(".json");
export { cmp, isRuleFile };

/** The Rules NPCs and talents can cite, by markup type. */
export type Rules = Pick<ApiRulesResponse, "states" | "qualities">;

/**
 * Reads the three fixed rule files. A bad file empties only its own block;
 * any other file is ignored with a warning.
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
    const stem = filename.slice(0, -5).toLowerCase();
    if (!isFixedStem(stem))
      return r.warnings.push(warning(path, "unknownRulesFile", {}));
    if (seen.has(stem))
      return r.warnings.push(
        warning(path, "duplicateRuleType", { type: stem }),
      );
    seen.add(stem);
    let raw: unknown;
    try {
      raw = JSON.parse(await readFile(join(rulesDir, filename), "utf8"));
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
    if (file.success) r[stem] = file.data.entries;
    else r.warnings.push(...schemaWarnings(path, file.error, []));
  };

  const names = entries.filter(isRuleFile).map((e) => e.name);
  for (const filename of names.sort(cmp)) await scanFile(filename);
  return r;
}

/** `GET /api/rules`: the fixed rule files, or the DATA_DIR error. */
export async function scanRules(
  dataDir: string | undefined,
): Promise<ScanResult<ApiRulesResponse>> {
  const open = await openDataDir(dataDir);
  return open.ok ? { ok: true, data: await scanRulesDir(open.data) } : open;
}

const idSet = (entries: readonly { id: string }[]) =>
  new Set(entries.map((e) => e.id));
/** The markup types are a fixed set: `states`, `qualities`, `talents` (#189). */
const buildRefLookup = (rules: Rules, talents: TalentRecord[] = []) =>
  new Map<string, Set<string>>([
    ["states", idSet(rules.states)],
    ["qualities", idSet(rules.qualities)],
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
  rules: Rules,
  sources?: ReadonlyMap<string, string>,
): ValidationWarning[] {
  const lu = buildRefLookup(rules, talents);
  return talents.flatMap((t) => {
    const path = sources?.get(t.id) ?? "common/talents";
    return checkRefs(extractTalentRuleRefs(t), lu, path);
  });
}
