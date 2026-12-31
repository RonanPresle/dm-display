/**
 * How the track editor reads and writes `music.json`. The API takes a scope's
 * whole list, so every write starts from the list as it is now, and is refused
 * if that list has warnings: the server leaves invalid tracks out of it, and
 * saving it would drop them.
 */
import {
  apiTrackListResponseSchema,
  extractYoutubeVideoId,
  type MusicTrack,
  type TrackList,
} from "@dm-display/shared";
import { getTrackList, NO_FILE, replaceTrackList } from "../api/client";
import type { CreateAccess, EntryAccess } from "../hooks/useEntryEditor";
import { TRACK_LIST_READ_ONLY } from "../i18n/catalog";
import { readReply, type ApiReply, type Fetch } from "./apiResponse";

export type TrackDraft = {
  title: string;
  url: string;
  /** Null for Common. */
  world: string | null;
};

type Entry = TrackList["entries"][number];

const trackReply = apiTrackListResponseSchema.transform(
  ({ music, warnings }) => ({ entry: music, warnings }),
);

const failed = (code: string, status: number): ApiReply => ({
  error: { error: { code, params: {} } },
  response: new Response(null, { status }),
});

/** A scope's list as it is now; a scope without `music.json` has an empty one. */
async function readList(world: string | null, fetchFn: Fetch) {
  // A write is never superseded, so its read is never aborted.
  const { signal } = new AbortController();
  const reply = await getTrackList(world, fetchFn, signal);
  if (reply.response.status === 404)
    return { ok: true as const, entries: [], warnings: [], etag: NO_FILE };
  const body = readReply(reply, apiTrackListResponseSchema);
  const etag = reply.response.headers.get("ETag");
  if (!body.ok || etag === null) return { ok: false as const, reply };
  const { music, warnings } = body.data;
  return { ok: true as const, entries: music.entries, warnings, etag };
}

/** A file deleted since it was read answers 412 with no `ETag`. */
async function put(
  world: string | null,
  entries: Entry[],
  etag: string,
  fetchFn: Fetch,
): Promise<ApiReply> {
  const reply = await replaceTrackList(world, { entries }, etag, fetchFn);
  if (reply.response.status !== 412 || reply.response.headers.has("ETag"))
    return reply;
  const gone = new Response(null, { status: 412, headers: { ETag: NO_FILE } });
  return { ...reply, response: gone };
}

const same = (a: Entry, b: Entry) => a.title === b.title && a.url === b.url;

const entryOf = (draft: TrackDraft): Entry => ({
  title: draft.title.trim(),
  url: draft.url.trim(),
});

/** Where `track` is in its scope's list: ids number the repeats of a video. */
function indexOfTrack(entries: readonly Entry[], track: MusicTrack) {
  let repeat = Number(track.id.split("~")[1] ?? 1);
  return entries.findIndex(
    (e) =>
      extractYoutubeVideoId(e.url) === track.videoId && (repeat -= 1) === 0,
  );
}

/** Adds `entry` at the end of `world`'s list, unless `once` and it is there. */
async function append(
  world: string | null,
  entry: Entry,
  once: boolean,
  fetchFn: Fetch,
): Promise<ApiReply | null> {
  const list = await readList(world, fetchFn);
  if (!list.ok) return list.reply;
  if (list.warnings.length > 0) return failed(TRACK_LIST_READ_ONLY, 409);
  if (once && list.entries.some((e) => same(e, entry))) return null;
  return put(world, [...list.entries, entry], list.etag, fetchFn);
}

/**
 * The first half of a move. A target that changed under it is no conflict of
 * the source: the save is refused, and sending it again reads the target anew.
 */
async function appendMoved(world: string | null, entry: Entry, fetchFn: Fetch) {
  const reply = await append(world, entry, true, fetchFn);
  return reply?.response.status === 412
    ? failed("preconditionFailed", 409)
    : reply;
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
  before: (() => Promise<ApiReply | null>) | null,
): Promise<ApiReply> {
  const list = await readList(track.world, fetchFn);
  if (!list.ok) return list.reply;
  if (list.etag === etag) {
    if (list.warnings.length > 0) return failed(TRACK_LIST_READ_ONLY, 409);
    const refused = await before?.();
    if (refused && !refused.response.ok) return refused;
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
    const reply = await getTrackList(track.world, fetchFn, signal);
    const body = readReply(reply, apiTrackListResponseSchema);
    // The file changed since the track list was loaded.
    return body.ok && indexOfTrack(body.data.music.entries, track) < 0
      ? failed("notFound", 404)
      : reply;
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
  schema: trackReply,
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
  world: string | null,
): CreateAccess<TrackList, TrackDraft> => ({
  draft: { title: "", url: "", world },
  create: async (draft, fetchFn) =>
    (await append(draft.world, entryOf(draft), false, fetchFn)) ??
    failed("internalError", 500),
  schema: trackReply,
});
