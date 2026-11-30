import type { Dirent } from "node:fs";
import { lstat, readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import {
  formatDefaultRuleLabel,
  ruleFileSchema,
  type SharedRules,
  type ValidationWarning,
} from "@dm-display/shared";

const errMsg = (e: unknown) => (e instanceof Error ? e.message : String(e));
const isRuleFile = (e: Dirent) =>
  e.isFile() && !e.name.startsWith(".") && e.name.endsWith(".json");

export async function scanRulesDir(
  dataDir: string,
  rulesEntryName = "rules",
): Promise<{ rules: SharedRules; warnings: ValidationWarning[] }> {
  const rules: SharedRules = {};
  const warnings: ValidationWarning[] = [];
  const warn = (filename: string, message: string) =>
    warnings.push({ world: "rules", filename, message });
  const rulesDir = join(dataDir, rulesEntryName);
  if (!(await lstat(rulesDir)).isDirectory()) {
    warn("rules", "rules is not a directory");
    return { rules, warnings };
  }
  const entries = await readdir(rulesDir, { withFileTypes: true });

  for (const filename of entries.filter(isRuleFile).map((e) => e.name)) {
    const type = filename.slice(0, -5).toLowerCase();
    let rawJson: unknown;
    try {
      rawJson = JSON.parse(await readFile(join(rulesDir, filename), "utf8"));
    } catch (err) {
      const prefix = err instanceof SyntaxError ? "Invalid JSON" : "Read error";
      warn(filename, `${prefix}: ${errMsg(err)}`);
      continue;
    }
    const parsed = ruleFileSchema.parse(rawJson);
    rules[type] = {
      type,
      label: parsed.label ?? formatDefaultRuleLabel(type),
      entries: parsed.entries,
    };
  }
  return { rules, warnings };
}
