import type { Dirent } from "node:fs";
import { lstat, readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import {
  talentSchema,
  type Talent,
  type ValidationWarning,
} from "@dm-display/shared";

type Issue = { path: PropertyKey[]; message: string };
const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const errMsg = (e: unknown) => (e instanceof Error ? e.message : String(e));
const isTalentFile = (e: Dirent) =>
  e.isFile() && !e.name.startsWith(".") && e.name.endsWith(".json");
const fmtIssue = (i: Issue) =>
  i.path.length ? `${i.path.map(String).join(".")}: ${i.message}` : i.message;
const fmt = ({ issues }: { issues: Issue[] }) =>
  issues.map(fmtIssue).join("; ");

export async function scanTalentsDir(
  dataDir: string,
  talentsEntryName = "talents",
): Promise<{ talents: Talent[]; warnings: ValidationWarning[] }> {
  const talents: Talent[] = [];
  const warnings: ValidationWarning[] = [];
  const warn = (filename: string, message: string) => {
    warnings.push({ world: "talents", filename, message });
  };
  const talentsDir = join(dataDir, talentsEntryName);
  let entries: Dirent[];
  try {
    if (!(await lstat(talentsDir)).isDirectory()) {
      warn("talents", "talents is not a directory");
      return { talents, warnings };
    }
    entries = await readdir(talentsDir, { withFileTypes: true });
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT")
      warn("talents", `Read error: ${errMsg(err)}`);
    return { talents, warnings };
  }
  const seen = new Set<string>();
  const scanFile = async (filename: string) => {
    let raw: unknown;
    try {
      raw = JSON.parse(await readFile(join(talentsDir, filename), "utf8"));
    } catch (err) {
      const p = err instanceof SyntaxError ? "Invalid JSON" : "Read error";
      return warn(filename, `${p}: ${errMsg(err)}`);
    }
    if (!Array.isArray(raw))
      return warn(filename, "Expected a JSON array of talents");
    for (const [i, item] of raw.entries()) {
      const parsed = talentSchema.safeParse(item);
      if (!parsed.success) {
        warn(filename, `Entry ${i}: ${fmt(parsed.error)}`);
        continue;
      }
      if (seen.has(parsed.data.id)) {
        warn(filename, `Duplicate talent id "${parsed.data.id}"`);
        continue;
      }
      seen.add(parsed.data.id);
      talents.push(parsed.data);
    }
  };

  const names = entries.filter(isTalentFile).map((e) => e.name);
  for (const filename of names.sort(cmp)) await scanFile(filename);
  talents.sort((a, b) => a.tier - b.tier || cmp(a.id, b.id));
  return { talents, warnings };
}
