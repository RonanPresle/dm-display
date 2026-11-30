import type { Dirent } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import {
  formatDefaultRuleLabel,
  ruleFileSchema,
  type SharedRules,
  type ValidationWarning,
} from "@dm-display/shared";

const isRuleFile = (e: Dirent) =>
  e.isFile() && !e.name.startsWith(".") && e.name.endsWith(".json");

export async function scanRulesDir(
  dataDir: string,
  rulesEntryName = "rules",
): Promise<{ rules: SharedRules; warnings: ValidationWarning[] }> {
  const rules: SharedRules = {};
  const warnings: ValidationWarning[] = [];
  const rulesDir = join(dataDir, rulesEntryName);
  const entries = await readdir(rulesDir, { withFileTypes: true });

  for (const filename of entries.filter(isRuleFile).map((e) => e.name)) {
    const type = filename.slice(0, -5).toLowerCase();
    const rawJson: unknown = JSON.parse(
      await readFile(join(rulesDir, filename), "utf8"),
    );
    const parsed = ruleFileSchema.parse(rawJson);
    rules[type] = {
      type,
      label: parsed.label ?? formatDefaultRuleLabel(type),
      entries: parsed.entries,
    };
  }
  return { rules, warnings };
}
