import type { Dirent } from "node:fs";
import { lstat, readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import {
  extractNpcRuleRefs,
  formatDefaultRuleLabel,
  ruleFileSchema,
  ruleTypeSchema,
  type NpcRecord,
  type SharedRules,
  type TalentRecord,
  type ValidationWarning,
} from "@dm-display/shared";

type Issue = { path: PropertyKey[]; message: string };
const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const errMsg = (e: unknown) => (e instanceof Error ? e.message : String(e));
const isRuleFile = (e: Dirent) =>
  e.isFile() && !e.name.startsWith(".") && e.name.endsWith(".json");
const fmtIssue = (i: Issue) =>
  i.path.length ? `${i.path.map(String).join(".")}: ${i.message}` : i.message;
const fmt = ({ issues }: { issues: Issue[] }) =>
  issues.map(fmtIssue).join("; ");
export { cmp, errMsg, fmt, isRuleFile };

export async function scanRulesDir(
  dataDir: string,
  rulesEntryName = "rules",
): Promise<{ rules: SharedRules; warnings: ValidationWarning[] }> {
  const rules: SharedRules = {};
  const warnings: ValidationWarning[] = [];
  const warn = (f: string, message: string) => {
    warnings.push({ world: "rules", filename: f, message });
  };
  const rulesDir = join(dataDir, rulesEntryName);
  let entries: Dirent[];
  try {
    if (!(await lstat(rulesDir)).isDirectory()) {
      warn("rules", "rules is not a directory");
      return { rules, warnings };
    }
    entries = await readdir(rulesDir, { withFileTypes: true });
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT")
      warn("rules", `Read error: ${errMsg(err)}`);
    return { rules, warnings };
  }

  const scanFile = async (filename: string) => {
    const typeRes = ruleTypeSchema.safeParse(filename.slice(0, -5));
    if (!typeRes.success) return warn(filename, fmt(typeRes.error));
    const type = typeRes.data;
    if (type === "talents")
      return warn(
        filename,
        'Reserved rule type "talents"; place talents in DATA_DIR/talents/',
      );
    if (Object.hasOwn(rules, type))
      return warn(filename, `Duplicate rule type "${type}"`);
    let raw: unknown;
    try {
      raw = JSON.parse(await readFile(join(rulesDir, filename), "utf8"));
    } catch (err) {
      const p = err instanceof SyntaxError ? "Invalid JSON" : "Read error";
      return warn(filename, `${p}: ${errMsg(err)}`);
    }
    const parsed = ruleFileSchema.safeParse(raw);
    if (!parsed.success) return warn(filename, fmt(parsed.error));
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

export function validateNpcRuleRefs(
  npcs: NpcRecord[],
  rules: SharedRules,
  talents: TalentRecord[] = [],
): ValidationWarning[] {
  const lookup = buildRefLookup(rules, talents);
  const warnings: ValidationWarning[] = [];
  for (const npc of npcs) {
    const seen = new Set<string>();
    for (const ref of extractNpcRuleRefs(npc)) {
      const key = `${ref.type}:${ref.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const ids = lookup.get(ref.type);
      if (!ids) {
        warnings.push({
          world: npc.world,
          filename: npc.filename,
          message: `Unknown rule type "${ref.type}" in "${key}"`,
        });
      } else if (!ids.has(ref.id)) {
        const kind = ref.type === "talents" ? "talent" : "rule";
        warnings.push({
          world: npc.world,
          filename: npc.filename,
          message: `Unknown ${kind} "${key}"`,
        });
      }
    }
  }
  return warnings;
}
