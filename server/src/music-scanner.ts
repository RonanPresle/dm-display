import { stat } from "node:fs/promises";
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
  } catch {
    return { ok: false, error: `DATA_DIR does not exist: ${dir}` };
  }
  return { ok: true, data: { tracks: [], warnings: [] } };
}
