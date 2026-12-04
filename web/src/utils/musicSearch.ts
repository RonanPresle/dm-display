import type { MusicTrack } from "@dm-display/shared";

export function matchesTrackQuery(track: MusicTrack, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return track.title.toLowerCase().includes(needle);
}

export function filterAndSortTracks(
  tracks: MusicTrack[],
  activeWorld: string,
  query: string,
): MusicTrack[] {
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
        a.title.localeCompare(b.title, undefined, { sensitivity: "base" }) ||
        a.id.localeCompare(b.id),
    );
}
