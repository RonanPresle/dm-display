import { z } from "zod";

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

export const musicEntrySchema = z
  .object({ title: z.string().trim(), url: z.string() })
  .transform(({ title, url }) => ({
    title,
    videoId: extractYoutubeVideoId(url) ?? "",
  }));

export type MusicEntry = z.infer<typeof musicEntrySchema>;
