import type { Dirent } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import {
  talentSchema,
  type Talent,
  type ValidationWarning,
} from "@dm-display/shared";

const errMsg = (e: unknown) => (e instanceof Error ? e.message : String(e));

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
    entries = await readdir(talentsDir, { withFileTypes: true });
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT")
      warn("talents", `Read error: ${errMsg(err)}`);
    return { talents, warnings };
  }
  for (const entry of entries) {
    const raw = JSON.parse(
      await readFile(join(talentsDir, entry.name), "utf8"),
    ) as unknown[];
    for (const item of raw) {
      const parsed = talentSchema.safeParse(item);
      if (parsed.success) talents.push(parsed.data);
    }
  }
  return { talents, warnings };
}
