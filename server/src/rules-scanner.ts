import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import {
  formatDefaultRuleLabel,
  ruleFileSchema,
  type SharedRules,
  type ValidationWarning,
} from "@dm-display/shared";

export async function scanRulesDir(
  dataDir: string,
  rulesEntryName = "rules",
): Promise<{ rules: SharedRules; warnings: ValidationWarning[] }> {
  const rules: SharedRules = {};
  const warnings: ValidationWarning[] = [];
  const rulesDir = join(dataDir, rulesEntryName);
  const entries = await readdir(rulesDir, { withFileTypes: true });

  for (const entry of entries) {
    const type = entry.name.slice(0, -5).toLowerCase();
    const rawJson: unknown = JSON.parse(
      await readFile(join(rulesDir, entry.name), "utf8"),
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
