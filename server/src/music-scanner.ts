import type { Dirent } from "node:fs";
import { lstat, readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import {
  musicEntrySchema,
  type ApiMusicResponse,
  type MusicTrack,
  type ValidationWarning,
} from "@dm-display/shared";
import { cmp, errMsg, fmt } from "./rules-scanner.ts";

export type MusicScanResult =
  | { ok: true; data: ApiMusicResponse }
  | { ok: false; error: string };

const FILE = "music.json";
const skipDir = (e: Dirent) => {
  const n = e.name.toLowerCase();
  return !e.isDirectory() || n.startsWith(".") || n === "rules" || n === "talents";
};

async function scanMusicFile(
  scopeDir: string,
  world: string | null,
): Promise<ApiMusicResponse> {
  const tracks: MusicTrack[] = [];
  const warnings: ValidationWarning[] = [];
  const scope = world ?? "global";
  const warn = (message: string) =>
    warnings.push({ world: scope, filename: FILE, message });
  const path = join(scopeDir, FILE);
  try {
    if (!(await lstat(path)).isFile()) {
      warn(`${FILE} is not a file`);
      return { tracks, warnings };
    }
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") {
      warn(`Read error: ${errMsg(err)}`);
    }
    return { tracks, warnings };
  }
  let raw: unknown;
  try {
    raw = JSON.parse(await readFile(path, "utf8"));
  } catch (err) {
    const kind = err instanceof SyntaxError ? "Invalid JSON" : "Read error";
    warn(`${kind}: ${errMsg(err)}`);
    return { tracks, warnings };
  }
  if (!Array.isArray(raw)) {
    warn("Expected a JSON array of tracks");
    return { tracks, warnings };
  }
  for (const [i, item] of raw.entries()) {
    const parsed = musicEntrySchema.safeParse(item);
    if (!parsed.success) warn(`Entry ${i}: ${fmt(parsed.error)}`);
    else tracks.push({ id: `${scope}/${i}`, ...parsed.data, world });
  }
  return { tracks, warnings };
}

export async function scanMusicDataDir(
  dataDir: string | undefined,
): Promise<MusicScanResult> {
  const dir = dataDir?.trim();
  if (!dir) return { ok: false, error: "DATA_DIR is not configured" };
  let entries: Dirent[];
  try {
    if (!(await stat(dir)).isDirectory()) {
      return { ok: false, error: `DATA_DIR is not a directory: ${dir}` };
    }
    entries = await readdir(dir, { withFileTypes: true });
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    const reason = code === "ENOENT" ? "does not exist" : "is not readable";
    return { ok: false, error: `DATA_DIR ${reason}: ${dir}` };
  }
  const worlds = entries
    .filter((e) => !skipDir(e))
    .map((e) => e.name)
    .sort(cmp);
  const scopes = await Promise.all([
    scanMusicFile(dir, null),
    ...worlds.map((w) => scanMusicFile(join(dir, w), w)),
  ]);
  return {
    ok: true,
    data: {
      tracks: scopes.flatMap((s) => s.tracks),
      warnings: scopes.flatMap((s) => s.warnings),
    },
  };
}
