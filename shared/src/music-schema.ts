import { z } from "zod";
import { catalogFileShellSchema } from "./schema-key.ts";

const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{11}$/;
const YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
]);

export function extractYoutubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (YOUTUBE_ID_RE.test(trimmed)) return trimmed;
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  let candidate: string | null = null;
  if (url.hostname === "youtu.be") {
    candidate = url.pathname.match(/^\/([^/]+)\/?$/)?.[1] ?? null;
  } else if (YOUTUBE_HOSTS.has(url.hostname)) {
    candidate = /^\/watch\/?$/.test(url.pathname)
      ? url.searchParams.get("v")
      : (url.pathname.match(/^\/(embed|shorts)\/([^/]+)\/?$/)?.[2] ?? null);
  }
  return candidate && YOUTUBE_ID_RE.test(candidate) ? candidate : null;
}

const text = z.string().trim().min(1);
export const youtubeVideoIdSchema = z
  .string()
  .regex(YOUTUBE_ID_RE, "Invalid YouTube video id");
const INVALID_URL = {
  message: "Invalid YouTube URL or video id",
  params: { code: "invalidYoutubeUrl" },
};
const youtubeUrlSchema = z.string().transform((val, ctx) => {
  const videoId = extractYoutubeVideoId(val);
  if (!videoId) {
    ctx.addIssue({ code: "custom", ...INVALID_URL });
    return z.NEVER;
  }
  return videoId;
});

/** A track as `music.json` holds it, its `url` kept as written. */
export const trackEntrySchema = z.object({
  title: text,
  url: z
    .string()
    .trim()
    .refine((url) => extractYoutubeVideoId(url) !== null, INVALID_URL),
});

export const musicEntrySchema = trackEntrySchema
  .extend({ url: youtubeUrlSchema })
  .transform(({ title, url }) => ({ title, videoId: url }));

/** A `music.json` file, every track checked: what authors write. The tracks sit under `entries` so the file can carry `$schema`. */
export const musicFileSchema = catalogFileShellSchema.extend({
  entries: z.array(musicEntrySchema),
});

/** A scope's whole track list, as the API reads and replaces it. */
export const trackListSchema = z.object({
  entries: z.array(trackEntrySchema),
});

/** Whose track list: a World's name, or `null` for Common. */
export type TrackScope = string | null;

/**
 * Content-derived track id: `<scope>/<videoId>`, then `~2`, `~3`... for the
 * repeats of a video in one list. Video ids hold no `/` or `~`, so ids stay
 * unique. World names are never empty, so an empty prefix keeps Common apart
 * from a World folder named "global".
 */
export function trackId(world: TrackScope, videoId: string, repeat: number) {
  const id = `${world ?? ""}/${videoId}`;
  return repeat === 1 ? id : `${id}~${repeat}`;
}

/** Which copy of its video a track is, from 1: what `trackId` was given. */
export const trackRepeat = (id: string) =>
  Number(id.slice(id.lastIndexOf("/")).split("~")[1] ?? 1);

export const musicTrackSchema = z.object({
  id: text,
  title: text,
  videoId: youtubeVideoIdSchema,
  world: text.nullable(),
});

export type MusicEntry = z.infer<typeof musicEntrySchema>;
export type MusicFile = z.infer<typeof musicFileSchema>;
export type TrackList = z.infer<typeof trackListSchema>;
export type MusicTrack = z.infer<typeof musicTrackSchema>;
