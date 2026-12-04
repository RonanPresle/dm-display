import { readdir, stat } from "node:fs/promises";
import type { ApiMusicResponse } from "@dm-display/shared";

export type MusicScanResult =
  | { ok: true; data: ApiMusicResponse }
  | { ok: false; error: string };

export async function scanMusicDataDir(
  dataDir: string | undefined,
): Promise<MusicScanResult> {
  const dir = dataDir?.trim();
  if (!dir) return { ok: false, error: "DATA_DIR is not configured" };
  try {
    if (!(await stat(dir)).isDirectory()) {
      return { ok: false, error: `DATA_DIR is not a directory: ${dir}` };
    }
    await readdir(dir, { withFileTypes: true });
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    const reason = code === "ENOENT" ? "does not exist" : "is not readable";
    return { ok: false, error: `DATA_DIR ${reason}: ${dir}` };
  }
  return { ok: true, data: { tracks: [], warnings: [] } };
}
