import { trackEntrySchema, type TrackList } from "@dm-display/shared";
import { readCatalogFile } from "./catalog-file.ts";
import { replaceEntries } from "./catalog-writer.ts";
import { MUSIC_FILE, scopePath, type Scope } from "./layout.ts";
import { resolveFile } from "./paths.ts";
import type { Written } from "./stored.ts";
import { readTextFile, type StaleWrite } from "./writer.ts";

const resolve = (dataDir: string, path: string) =>
  resolveFile(dataDir, path.split("/"));

/**
 * A scope's `music.json` as written: its valid tracks, with the warnings of
 * the others. `dataDir` is the real path `openDataDir` gave, a World's name a
 * safe folder name.
 */
export async function readTrackList(dataDir: string, scope: Scope) {
  const path = scopePath(scope, MUSIC_FILE);
  const found = await resolve(dataDir, path);
  if (!found.ok) return found;
  // Read before the entries: a change in between gives a stale ETag, not a
  // lost edit.
  const file = await readTextFile(dataDir, path);
  if (!file) return { ok: false as const, code: "notFound" as const };
  const read = await readCatalogFile(dataDir, path, trackEntrySchema);
  return {
    ok: true as const,
    entries: read.entries.map((entry) => entry.value),
    warnings: read.warnings,
    etag: file.etag,
  };
}

/**
 * Replaces a scope's track list, if `music.json` has the ETag `expected`
 * (`null`: there must be none yet) and no invalid track. A link out of DATA_DIR is never followed.
 */
export async function writeTrackList(
  dataDir: string,
  scope: Scope,
  { entries }: TrackList,
  expected: string | null,
): Promise<
  Written | { ok: false; code: "forbidden" | "invalidEntries" } | StaleWrite
> {
  const path = scopePath(scope, MUSIC_FILE);
  const found = await resolve(dataDir, path);
  if (!found.ok && found.code === "forbidden")
    return { ok: false, code: "forbidden" };
  return replaceEntries(dataDir, path, entries, trackEntrySchema, expected);
}
