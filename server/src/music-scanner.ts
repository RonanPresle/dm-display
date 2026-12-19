import { musicEntrySchema, type MusicTrack } from "@dm-display/shared";
import { readCatalogFile } from "./catalog-file.ts";
import { MUSIC_FILE, scopePath, scopeWorld, type Scope } from "./layout.ts";

/**
 * Content-derived id: `<scope>/<videoId>`. A repeat of the same video in one
 * file gets `~2`, `~3`...; video ids never contain `/` or `~`, so ids stay unique.
 */
function trackId(scope: string, videoId: string, seen: Map<string, number>) {
  const n = (seen.get(videoId) ?? 0) + 1;
  seen.set(videoId, n);
  return n === 1 ? `${scope}/${videoId}` : `${scope}/${videoId}~${n}`;
}

/** The tracks of one scope's `music.json`, with that file's warnings. */
export async function readMusic(dataDir: string, scope: Scope) {
  const world = scopeWorld(scope);
  const file = await readCatalogFile(
    dataDir,
    scopePath(scope, MUSIC_FILE),
    musicEntrySchema,
  );
  // World names are never empty, so "" keeps Common ids ("/<videoId>")
  // distinct from a World folder named "global".
  const prefix = world ?? "";
  const seen = new Map<string, number>();
  const tracks: MusicTrack[] = file.entries.map(({ value }) => ({
    id: trackId(prefix, value.videoId, seen),
    ...value,
    world,
  }));
  return { tracks, warnings: file.warnings };
}
