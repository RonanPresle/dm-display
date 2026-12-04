const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{11}$/;

export function extractYoutubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  return YOUTUBE_ID_RE.test(trimmed) ? trimmed : null;
}
