import { readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import {
  musicEntrySchema,
  type ApiMusicResponse,
  type MusicTrack,
} from "@dm-display/shared";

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
  let text: string;
  try {
    text = await readFile(join(dir, "music.json"), "utf8");
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") {
      return { ok: true, data: { tracks: [], warnings: [] } };
    }
    throw err;
  }
  const raw = JSON.parse(text);
  const tracks: MusicTrack[] = [];
  for (const [i, item] of (raw as unknown[]).entries()) {
    const parsed = musicEntrySchema.parse(item);
    tracks.push({ id: `global/${i}`, ...parsed, world: null });
  }
  return { ok: true, data: { tracks, warnings: [] } };
}
