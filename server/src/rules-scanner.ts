import type { Dirent } from "node:fs";
import { lstat, readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import {
  formatDefaultRuleLabel,
  ruleFileSchema,
  ruleTypeSchema,
  type SharedRules,
  type ValidationWarning,
} from "@dm-display/shared";

const compareNames = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const errMsg = (e: unknown) => (e instanceof Error ? e.message : String(e));
const isRuleFile = (e: Dirent) =>
  e.isFile() && !e.name.startsWith(".") && e.name.endsWith(".json");
const fmtIssue = (i: { path: PropertyKey[]; message: string }) =>
  i.path.length ? `${i.path.map(String).join(".")}: ${i.message}` : i.message;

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

  for (const filename of entries
    .filter(isRuleFile)
    .map((e) => e.name)
    .sort(compareNames)) {
    const typeRes = ruleTypeSchema.safeParse(filename.slice(0, -5));
    if (!typeRes.success) {
      warn(filename, typeRes.error.issues.map(fmtIssue).join("; "));
      continue;
    }
    const type = typeRes.data;
    if (Object.hasOwn(rules, type)) {
      warn(filename, `Duplicate rule type "${type}"`);
      continue;
    }
    let rawJson: unknown;
    try {
      rawJson = JSON.parse(await readFile(join(rulesDir, filename), "utf8"));
    } catch (err) {
      const prefix = err instanceof SyntaxError ? "Invalid JSON" : "Read error";
      warn(filename, `${prefix}: ${errMsg(err)}`);
      continue;
    }
    const parsed = ruleFileSchema.safeParse(rawJson);
    if (!parsed.success) {
      warn(filename, parsed.error.issues.map(fmtIssue).join("; "));
      continue;
    }
    rules[type] = {
      type,
      label: parsed.data.label ?? formatDefaultRuleLabel(type),
      entries: parsed.data.entries,
    };
  }
  return { rules, warnings };
}
