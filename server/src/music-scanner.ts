import { lstat } from "node:fs/promises";
import { join } from "node:path";
import {
  musicEntrySchema,
  musicFileShellSchema,
  type ApiMusicResponse,
  type MusicTrack,
  type ValidationWarning,
} from "@dm-display/shared";
import { errCode } from "./errors.ts";
import {
  COMMON,
  listWorlds,
  openDataDir,
  WORLDS,
  type ScanResult,
} from "./layout.ts";
import { readJsonFile } from "./json-file.ts";
import { fileWarning, schemaWarnings, warning } from "./warnings.ts";

const FILE = "music.json";

/**
 * Content-derived id: `<scope>/<videoId>`. A repeat of the same video in one
 * file gets `~2`, `~3`...; video ids never contain `/` or `~`, so ids stay unique.
 */
function trackId(scope: string, videoId: string, seen: Map<string, number>) {
  const n = (seen.get(videoId) ?? 0) + 1;
  seen.set(videoId, n);
  return n === 1 ? `${scope}/${videoId}` : `${scope}/${videoId}~${n}`;
}

async function scanScope(dir: string, world: string | null) {
  // World names are never empty, so "" keeps global ids ("/0") distinct from
  // a world folder named "global".
  const scope = world ?? "";
  const tracks: MusicTrack[] = [];
  const seen = new Map<string, number>();
  const warnings: ValidationWarning[] = [];
  const rel =
    world === null ? `${COMMON}/${FILE}` : `${WORLDS}/${world}/${FILE}`;
  const fail = (...w: ValidationWarning[]) => ({ tracks, warnings: w });
  const path = join(dir, FILE);
  let raw: unknown;
  try {
    if (!(await lstat(path)).isFile())
      return fail(warning(rel, "notAFile", {}));
    raw = await readJsonFile(path);
  } catch (err) {
    if (errCode(err) === "ENOENT") return { tracks, warnings };
    return fail(fileWarning(rel, err));
  }
  if (Array.isArray(raw)) return fail(warning(rel, "musicFileIsArray", {}));
  const file = musicFileShellSchema.safeParse(raw);
  if (!file.success) return fail(...schemaWarnings(rel, file.error, []));
  for (const [i, item] of file.data.entries.entries()) {
    const p = musicEntrySchema.safeParse(item);
    if (!p.success)
      warnings.push(...schemaWarnings(rel, p.error, ["entries", i]));
    else
      tracks.push({
        id: trackId(scope, p.data.videoId, seen),
        ...p.data,
        world,
      });
  }
  return { tracks, warnings };
}

export async function scanMusicDataDir(
  dataDir: string | undefined,
): Promise<ScanResult<ApiMusicResponse>> {
  const open = await openDataDir(dataDir);
  if (!open.ok) return open;
  const dir = open.data;
  const worlds = await listWorlds(dir);
  const scopes = await Promise.all([
    scanScope(join(dir, COMMON), null),
    ...worlds.names.map((w) => scanScope(join(dir, WORLDS, w), w)),
  ]);
  const tracks = scopes.flatMap((s) => s.tracks);
  const warnings = scopes.flatMap((s) => s.warnings);
  return { ok: true, data: { tracks, warnings } };
}
