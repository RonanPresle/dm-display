import type { TrackList } from "@dm-display/shared";
import { listWorlds, scopeOf } from "../storage/layout.ts";
import { readTrackList, writeTrackList } from "../storage/music-file.ts";
import {
  notFound,
  type EntryResult,
  type Saved,
  type WriteFailure,
} from "./result.ts";

/** Common is every DATA_DIR's; a World has to be one of its folders. */
const hasScope = async (dataDir: string, world: string | null) =>
  world === null || (await listWorlds(dataDir)).names.includes(world);

/** The track list of Common (`world` null) or of a World. */
export async function getTrackList(
  dataDir: string,
  world: string | null,
): Promise<EntryResult<TrackList>> {
  if (!(await hasScope(dataDir, world))) return notFound;
  const read = await readTrackList(dataDir, scopeOf(world));
  if (!read.ok) return read;
  const { entries, etag, warnings } = read;
  return { ok: true, entity: { entries }, etag, warnings };
}

/**
 * Replaces the track list if its ETag is `expected`, or creates it when
 * `expected` is `null` and there is none.
 */
export async function saveTrackList(
  dataDir: string,
  world: string | null,
  list: TrackList,
  expected: string | null,
): Promise<Saved<TrackList> | WriteFailure> {
  if (!(await hasScope(dataDir, world))) return notFound;
  const written = await writeTrackList(dataDir, scopeOf(world), list, expected);
  if (!written.ok) return written;
  return { ok: true, entity: list, etag: written.etag, warnings: [] };
}
