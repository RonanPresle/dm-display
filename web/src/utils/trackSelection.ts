import {
  extractYoutubeVideoId,
  trackId,
  type MusicTrack,
} from "@dm-display/shared";
import type { TrackDraft } from "./trackDraft";

/** The track picked for playback: the same one after an edit of it. */
export function afterSave(
  selected: MusicTrack | null,
  previous: MusicTrack,
  saved: TrackDraft,
): MusicTrack | null {
  if (selected?.id !== previous.id) return selected;
  const videoId = extractYoutubeVideoId(saved.url);
  if (videoId === null) return selected;
  const { title, world } = saved;
  // Edited in place, it is still the same copy of a repeated video.
  const inPlace = videoId === previous.videoId && world === previous.world;
  const id = inPlace ? previous.id : trackId(world, videoId, 1);
  return { id, title, videoId, world };
}
