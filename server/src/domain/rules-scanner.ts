import {
  createReferenceResolver,
  markupTexts,
  npcTextFields,
  OFFICIAL_RULES,
  talentTextFields,
  type ApiRulesResponse,
  type NpcRecord,
  type RuleEntry,
  type SkillEntry,
  type TalentRecord,
  type UnresolvedReference,
  type ValidationWarning,
} from "@dm-display/shared";
import { readRuleFiles } from "../storage/rules-files.ts";
import { warning } from "../storage/warnings.ts";
import { mergeOfficial, type CustomEntry } from "./merge-official.ts";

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
 * The Custom Rules of the fixed rule files. A Rule reusing an Official id, or
 * an earlier id of its file, is dropped with `duplicateRuleId`.
 */
export async function scanRulesDir(dataDir: string): Promise<CustomRules> {
  const r: CustomRules = { states: [], qualities: [], warnings: [] };
  for (const { warnings, block } of await readRuleFiles(dataDir)) {
    r.warnings.push(...warnings);
    if (!block) continue;
    const { stem, path } = block;
    const custom = block.entries.map((e) => ({ ...e, path }));
    const merged = mergeOfficial(
      OFFICIAL_RULES[stem],
      custom,
      "duplicateRuleId",
    );
    r[stem].push(...merged.entries);
    r.warnings.push(...merged.warnings);
  }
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

/** The warnings of the References of one entry's `texts`, on its file. */
export const validateRefs = (
  texts: string[],
  path: string,
  rules: Rules,
  talents: readonly TalentRecord[],
): ValidationWarning[] => refWarnings(rules, talents)(texts, path);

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
