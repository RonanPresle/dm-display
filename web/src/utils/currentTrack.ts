import type { MusicTrack } from "@dm-display/shared";

/**
 * Maps the selected track onto the latest scan. Track ids are positional,
 * so a match needs the same video and world; null when it was removed.
 */
export function resolveCurrentTrack(
  tracks: MusicTrack[],
  selected: MusicTrack | null,
): MusicTrack | null {
  if (!selected) return null;
  const same = (t: MusicTrack) =>
    t.videoId === selected.videoId && t.world === selected.world;
  return (
    tracks.find((t) => t.id === selected.id && same(t)) ??
    tracks.find(same) ??
    null
  );
}
