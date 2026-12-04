import type { MusicTrack } from "@dm-display/shared";

export function matchesTrackQuery(track: MusicTrack, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return track.title.toLowerCase().includes(needle);
}
