import { musicEntrySchema, trackId, type MusicTrack } from "@dm-display/shared";
import { readCatalogFile } from "./catalog-file.ts";
import { MUSIC_FILE, scopePath, scopeWorld, type Scope } from "./layout.ts";

/** The tracks of one scope's `music.json`, with that file's warnings. */
export async function readMusic(dataDir: string, scope: Scope) {
  const world = scopeWorld(scope);
  const file = await readCatalogFile(
    dataDir,
    scopePath(scope, MUSIC_FILE),
    musicEntrySchema,
  );
  const seen = new Map<string, number>();
  const tracks: MusicTrack[] = file.entries.map(({ value }) => {
    const repeat = (seen.get(value.videoId) ?? 0) + 1;
    seen.set(value.videoId, repeat);
    return { id: trackId(world, value.videoId, repeat), ...value, world };
  });
  return { tracks, warnings: file.warnings };
}
