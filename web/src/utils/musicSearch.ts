import type { MusicTrack } from "@dm-display/shared";

export function matchesTrackQuery(track: MusicTrack, query: string): boolean {
  const needle = query.trim();
  if (!needle) return true;
  return track.title.includes(needle);
}
