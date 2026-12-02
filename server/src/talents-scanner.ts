import type { Dirent } from "node:fs";
import { lstat, readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import {
  talentSchema,
  type TalentRecord,
  type ValidationWarning,
} from "@dm-display/shared";
import { cmp, errMsg, fmt, isRuleFile as isJson } from "./rules-scanner.ts";

export async function scanTalentsDir(
  dataDir: string,
  talentsEntryName = "talents",
): Promise<{
  talents: TalentRecord[];
  warnings: ValidationWarning[];
  sources: Map<string, string>;
}> {
  const talents: TalentRecord[] = [];
  const warnings: ValidationWarning[] = [];
  const sources = new Map<string, string>();
  const warn = (filename: string, message: string) =>
    warnings.push({ world: "talents", filename, message });
  const dir = join(dataDir, talentsEntryName);
  let entries: Dirent[];
  try {
    if (!(await lstat(dir)).isDirectory()) {
      warn("talents", "talents is not a directory");
      return { talents, warnings, sources };
    }
    entries = await readdir(dir, { withFileTypes: true });
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT")
      warn("talents", `Read error: ${errMsg(err)}`);
    return { talents, warnings, sources };
  }
  const scanFile = async (fileDir: string, f: string, isCustom: boolean) => {
    const wf = isCustom ? `custom/${f}` : f;
    let raw: unknown;
    try {
      raw = JSON.parse(await readFile(join(fileDir, f), "utf8"));
    } catch (e) {
      const k = e instanceof SyntaxError ? "Invalid JSON" : "Read error";
      return warn(wf, `${k}: ${errMsg(e)}`);
    }
    if (!Array.isArray(raw))
      return warn(wf, "Expected a JSON array of talents");
    for (const [i, item] of raw.entries()) {
      const p = talentSchema.safeParse(item);
      if (!p.success) warn(wf, `Entry ${i}: ${fmt(p.error)}`);
      else if (sources.has(p.data.id))
        warn(wf, `Duplicate talent id "${p.data.id}"`);
      else {
        sources.set(p.data.id, wf);
        talents.push({ ...p.data, isCustom });
      }
    }
  };
  const names = entries.filter(isJson).map((e) => e.name);
  for (const f of names.sort(cmp)) await scanFile(dir, f, false);
  const custom = entries
    .filter((e) => e.name.toLowerCase() === "custom")
    .map((e) => e.name)
    .sort(cmp)[0];
  if (custom) {
    const cDir = join(dir, custom);
    try {
      if (!(await lstat(cDir)).isDirectory()) {
        warn("custom", "talents/custom is not a directory");
      } else {
        const cEntries = await readdir(cDir, { withFileTypes: true });
        for (const f of cEntries
          .filter(isJson)
          .map((e) => e.name)
          .sort(cmp))
          await scanFile(cDir, f, true);
      }
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "ENOENT")
        warn("custom", `Read error: ${errMsg(err)}`);
    }
  }
  talents.sort((a, b) => a.tier - b.tier || cmp(a.id, b.id));
  return { talents, warnings, sources };
}
