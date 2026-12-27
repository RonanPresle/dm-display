import type { Dirent } from "node:fs";
import { lstat, readdir } from "node:fs/promises";
import { join } from "node:path";
import {
  ruleEntrySchema,
  type RuleEntry,
  type ValidationWarning,
} from "@dm-display/shared";
import { readCatalogFile, type CatalogEntry } from "./catalog-file.ts";
import { cmp, isVisibleFile } from "./dir-entries.ts";
import { errCode } from "./errors.ts";
import { RULES_DIR as RULES } from "./layout.ts";
import { fileWarning, warning } from "./warnings.ts";

/** The only files `common/rules/` holds (#189), by lowercase stem. */
const RULE_FILES = ["states", "qualities"] as const;
type RuleStem = (typeof RULE_FILES)[number];
const isFixedStem = (stem: string): stem is RuleStem =>
  RULE_FILES.some((f) => f === stem);
const stemOf = (filename: string) =>
  filename.toLowerCase().replace(/\.json$/, "");
/** Whether `filename` is one of the rule files, as the reader reads them. */
export const isRuleFileName = (filename: string) =>
  filename.endsWith(".json") && isFixedStem(stemOf(filename));

/** What one visible entry of `common/rules/`, or the folder itself, gave. */
export type RuleFile = {
  warnings: ValidationWarning[];
  /** Absent when nothing was read: not one of the fixed rule files. */
  block?: { stem: RuleStem; path: string; entries: CatalogEntry<RuleEntry>[] };
};

const skipped = (w: ValidationWarning): RuleFile => ({ warnings: [w] });

/**
 * Reads the two fixed rule files, in file name order. A bad file empties only
 * its own block, a bad entry costs only itself; any other visible file, JSON
 * or not, is ignored with a warning.
 */
export async function readRuleFiles(dataDir: string): Promise<RuleFile[]> {
  const rulesDir = join(dataDir, RULES);
  let entries: Dirent[];
  try {
    if (!(await lstat(rulesDir)).isDirectory())
      return [skipped(warning(RULES, "notADirectory", {}))];
    entries = await readdir(rulesDir, { withFileTypes: true });
  } catch (err) {
    return errCode(err) === "ENOENT" ? [] : [skipped(fileWarning(RULES, err))];
  }

  const seen = new Set<string>();
  const readOne = async (filename: string): Promise<RuleFile> => {
    const path = `${RULES}/${filename}`;
    const stem = stemOf(filename);
    if (!filename.endsWith(".json") || !isFixedStem(stem))
      return skipped(warning(path, "unknownRulesFile", {}));
    if (seen.has(stem))
      return skipped(warning(path, "duplicateRuleType", { type: stem }));
    seen.add(stem);
    const file = await readCatalogFile(dataDir, path, ruleEntrySchema);
    return {
      warnings: file.warnings,
      block: { stem, path, entries: file.entries },
    };
  };

  const names = entries.filter(isVisibleFile).map((e) => e.name);
  const files: RuleFile[] = [];
  for (const filename of names.sort(cmp)) files.push(await readOne(filename));
  return files;
}
