import { lstat, readdir } from "node:fs/promises";
import { join } from "node:path";
import type { ValidationWarning } from "@dm-display/shared";
import { errCode } from "./errors.ts";
import { fileWarning, warning } from "./warnings.ts";

/** DATA_DIR holds only these two folders (ADR 0002). */
export const COMMON = "common";
export const WORLDS = "worlds";

/** Every folder under `worlds/` is a World; hidden entries are skipped. */
export async function listWorlds(
  dataDir: string,
): Promise<{ names: string[]; warnings: ValidationWarning[] }> {
  const dir = join(dataDir, WORLDS);
  try {
    if (!(await lstat(dir)).isDirectory())
      return { names: [], warnings: [warning(WORLDS, "notADirectory", {})] };
    const entries = await readdir(dir, { withFileTypes: true });
    const names = entries
      .filter((e) => e.isDirectory() && !e.name.startsWith("."))
      .map((e) => e.name);
    return { names: names.sort(), warnings: [] };
  } catch (err) {
    const warnings =
      errCode(err) === "ENOENT" ? [] : [fileWarning(WORLDS, err)];
    return { names: [], warnings };
  }
}
