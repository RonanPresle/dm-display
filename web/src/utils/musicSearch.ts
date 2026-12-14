import type { MusicTrack } from "@dm-display/shared";
import type { Language } from "./language";
import { collatorFor, matchesSearch } from "./textSearch";

export const matchesTrackQuery = (track: MusicTrack, query: string): boolean =>
  matchesSearch(query, [track.title]);

/** Tracks of `activeWorld` (all when empty), global ones first, by title. */
export function filterAndSortTracks(
  tracks: MusicTrack[],
  activeWorld: string,
  query: string,
  language: Language,
): MusicTrack[] {
  const { compare } = collatorFor(language);
  return tracks
    .filter(
      (track) =>
        (activeWorld === "" ||
          track.world === null ||
          track.world === activeWorld) &&
        matchesTrackQuery(track, query),
    )
    .sort(
      (a, b) =>
        Number(a.world !== null) - Number(b.world !== null) ||
        compare(a.title, b.title) ||
        compare(a.id, b.id),
    );
}
