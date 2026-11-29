import type { Dirent } from "node:fs";
import { readdir, stat } from "node:fs/promises";
import type { ApiDataResponse, WorldSummary } from "@dm-display/shared";

export type ScanResult =
  { ok: true; data: ApiDataResponse } | { ok: false; error: string };

export async function scanDataDir(
  dataDir: string | undefined,
): Promise<ScanResult> {
  const dir = dataDir?.trim();
  if (!dir) {
    return { ok: false, error: "DATA_DIR is not configured" };
  }

  let entries: Dirent[];
  try {
    const info = await stat(dir);
    if (!info.isDirectory()) {
      return { ok: false, error: `DATA_DIR is not a directory: ${dir}` };
    }
    entries = await readdir(dir, { withFileTypes: true });
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    const reason = code === "ENOENT" ? "does not exist" : "is not readable";
    return { ok: false, error: `DATA_DIR ${reason}: ${dir}` };
  }

  const worldNames = entries
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
    .map((entry) => entry.name)
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

  const worlds: WorldSummary[] = worldNames.map((name) => ({
    name,
    hasScenario: false,
  }));

  return { ok: true, data: { worlds, npcs: [], warnings: [] } };
}
