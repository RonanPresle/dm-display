import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import {
  talentSchema,
  type Talent,
  type ValidationWarning,
} from "@dm-display/shared";

export async function scanTalentsDir(
  dataDir: string,
  talentsEntryName = "talents",
): Promise<{ talents: Talent[]; warnings: ValidationWarning[] }> {
  const talents: Talent[] = [];
  const warnings: ValidationWarning[] = [];
  const talentsDir = join(dataDir, talentsEntryName);
  const entries = await readdir(talentsDir, { withFileTypes: true });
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
