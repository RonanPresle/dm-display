import type { MusicTrack } from "@dm-display/shared";

export function matchesTrackQuery(_track: MusicTrack, query: string): boolean {
  return query.trim() === "";
}
