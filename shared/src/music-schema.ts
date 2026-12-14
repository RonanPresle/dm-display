import { z } from "zod";
import { schemaKey } from "./schema-key.ts";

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
const youtubeUrlSchema = z.string().transform((val, ctx) => {
  const videoId = extractYoutubeVideoId(val);
  if (!videoId) {
    ctx.addIssue({
      code: "custom",
      message: "Invalid YouTube URL or video id",
      params: { code: "invalidYoutubeUrl" },
    });
    return z.NEVER;
  }
  return videoId;
});

export const musicEntrySchema = z
  .object({ title: text, url: youtubeUrlSchema })
  .transform(({ title, url }) => ({ title, videoId: url }));

/**
 * A `music.json` file, with each entry left unparsed so that a bad entry costs
 * only itself. The tracks sit under `entries` so the file can carry `$schema`.
 */
export const musicFileShellSchema = z.object({
  ...schemaKey,
  entries: z.array(z.unknown()),
});

/** The same file with every entry checked: what authors write. */
export const musicFileSchema = musicFileShellSchema.extend({
  entries: z.array(musicEntrySchema),
});

export const musicTrackSchema = z.object({
  id: text,
  title: text,
  videoId: youtubeVideoIdSchema,
  world: text.nullable(),
});

export type MusicEntry = z.infer<typeof musicEntrySchema>;
export type MusicFile = z.infer<typeof musicFileSchema>;
export type MusicTrack = z.infer<typeof musicTrackSchema>;
