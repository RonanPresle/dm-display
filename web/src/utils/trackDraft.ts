/**
 * How the track editor reads and writes `music.json`. The API takes a scope's
 * whole list, so every write starts from the list as it is now. The server
 * refuses to replace a list that holds invalid tracks, which it would erase.
 */
import {
  apiTrackListResponseSchema,
  extractYoutubeVideoId,
  trackRepeat,
  type MusicTrack,
  type TrackList,
  type TrackScope,
} from "@dm-display/shared";
import { getTrackList, replaceTrackList } from "../api/client";
import type {
  CreateAccess,
  EntryAccess,
  EntryBody,
} from "../hooks/useEntryEditor";
import { NETWORK_ERRORS } from "../i18n/catalog";
import {
  fileOutcomeOf,
  isRefusedAs,
  NO_FILE,
  outcomeOf,
  refused,
  type Fetch,
  type Outcome,
} from "./apiResponse";

export type TrackDraft = {
  title: string;
  url: string;
  world: TrackScope;
};

type Entry = TrackList["entries"][number];

const REPLY = apiTrackListResponseSchema.transform(({ music, warnings }) => ({
  entry: music,
  warnings,
}));
const listRead = outcomeOf(REPLY);
const listWritten = fileOutcomeOf(REPLY);

type ListOutcome = Outcome<EntryBody<TrackList>>;

/** A scope's list as it is now; a scope without `music.json` has an empty one. */
async function readList(world: TrackScope, fetchFn: Fetch) {
  // A write is never superseded, so its read is never aborted.
  const { signal } = new AbortController();
  const read = await listRead(getTrackList(world, fetchFn, signal));
  if (isRefusedAs(read, "notFound"))
    return { ok: true as const, entries: [], warnings: [], etag: NO_FILE };
  if (!read.ok) return read;
  const { data, etag } = read;
  if (etag === null) return refused(NETWORK_ERRORS.invalidResponse);
  const { entry, warnings } = data;
  return { ok: true as const, entries: entry.entries, warnings, etag };
}

const put = (
  world: TrackScope,
  entries: Entry[],
  etag: string,
  fetchFn: Fetch,
): Promise<ListOutcome> =>
  listWritten(replaceTrackList(world, { entries }, etag, fetchFn));

const same = (a: Entry, b: Entry) => a.title === b.title && a.url === b.url;

const entryOf = (draft: TrackDraft): Entry => ({
  title: draft.title.trim(),
  url: draft.url.trim(),
});

/** Where `track` is in its scope's list. */
function indexOfTrack(entries: readonly Entry[], track: MusicTrack) {
  let repeat = trackRepeat(track.id);
  return entries.findIndex(
    (e) =>
      extractYoutubeVideoId(e.url) === track.videoId && (repeat -= 1) === 0,
  );
}

/** Adds `entry` at the end of `world`'s list, unless `once` and it is there. */
async function append(
  world: TrackScope,
  entry: Entry,
  once: boolean,
  fetchFn: Fetch,
): Promise<ListOutcome | null> {
  const list = await readList(world, fetchFn);
  if (!list.ok) return list;
  if (once && list.entries.some((e) => same(e, entry))) return null;
  return put(world, [...list.entries, entry], list.etag, fetchFn);
}

/**
 * The first half of a move. A target that changed under it is no conflict of
 * the source: the save is refused, and sending it again reads the target anew.
 */
async function appendMoved(world: TrackScope, entry: Entry, fetchFn: Fetch) {
  const outcome = await append(world, entry, true, fetchFn);
  return outcome && isRefusedAs(outcome, "preconditionFailed")
    ? refused("preconditionFailed")
    : outcome;
}

/**
 * Rewrites the list `track` is in, over the version `etag`; `next` null takes
 * the track out. `before` runs only while that version still is the current one.
 */
async function rewrite(
  track: MusicTrack,
  opened: TrackList,
  next: Entry | null,
  etag: string,
  fetchFn: Fetch,
  before: (() => Promise<ListOutcome | null>) | null,
): Promise<ListOutcome> {
  const list = await readList(track.world, fetchFn);
  if (!list.ok) return list;
  if (before && list.etag === etag) {
    // Refused before the other list is written: a move must not stop halfway.
    if (list.warnings.length > 0) return refused("invalidEntries");
    const moved = await before();
    if (moved && !moved.ok) return moved;
  }
  const original = opened.entries[indexOfTrack(opened.entries, track)];
  const at = list.entries.findIndex((e) => original && same(e, original));
  const entries = [...list.entries];
  // Gone only when overwriting an edit made elsewhere: the draft is added back.
  if (at < 0) entries.push(...(next ? [next] : []));
  else entries.splice(at, 1, ...(next ? [next] : []));
  return put(track.world, entries, etag, fetchFn);
}

export const trackAccess = (
  track: MusicTrack,
): EntryAccess<TrackList, TrackDraft> => ({
  load: async (fetchFn, signal) => {
    const read = await listRead(getTrackList(track.world, fetchFn, signal));
    // The file changed since the track list was loaded.
    return read.ok && indexOfTrack(read.data.entry.entries, track) < 0
      ? refused("notFound")
      : read;
  },
  replace: (draft, opened, etag, fetchFn) => {
    const entry = entryOf(draft);
    if (draft.world === track.world)
      return rewrite(track, opened, entry, etag, fetchFn, null);
    // A move: the target is written first, so a failure never loses the track.
    return rewrite(track, opened, null, etag, fetchFn, () =>
      appendMoved(draft.world, entry, fetchFn),
    );
  },
  remove: (opened, etag, fetchFn) =>
    rewrite(track, opened, null, etag, fetchFn, null),
  toDraft: (list) => {
    const entry = list.entries[indexOfTrack(list.entries, track)];
    return {
      title: entry?.title ?? "",
      url: entry?.url ?? "",
      world: track.world,
    };
  },
});

/** A blank track in `world`, added to whichever scope the draft ends on. */
export const newTrackAccess = (
  world: TrackScope,
): CreateAccess<TrackList, TrackDraft> => ({
  draft: { title: "", url: "", world },
  create: async (draft, fetchFn) =>
    (await append(draft.world, entryOf(draft), false, fetchFn)) ??
    refused("internalError"),
});
