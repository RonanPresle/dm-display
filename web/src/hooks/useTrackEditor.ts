import { extractYoutubeVideoId, type MusicTrack } from "@dm-display/shared";
import { useCallback, useRef, useState } from "react";
import type { TrackDraft } from "../utils/trackDraft";
import {
  trackTargetKey,
  type TrackEditorTarget,
} from "../utils/trackEditorTarget";
import { resolveCurrentTrack } from "../utils/currentTrack";
import { useEditorTarget } from "./useEditorTarget";

/** The track picked for playback: the same one after an edit of it. */
function afterSave(
  selected: MusicTrack | null,
  previous: MusicTrack,
  saved: TrackDraft,
): MusicTrack | null {
  if (selected?.id !== previous.id) return selected;
  const videoId = extractYoutubeVideoId(saved.url);
  if (videoId === null) return selected;
  const { title, world } = saved;
  return { id: `${world ?? ""}/${videoId}`, title, videoId, world };
}

type Music = { tracks: MusicTrack[]; refresh: () => Promise<unknown> };

/** The playing track and the track editor, which each change the other. */
export function useTrackEditor(music: Music) {
  const [selected, setSelected] = useState<MusicTrack | null>(null);
  const current = resolveCurrentTrack(music.tracks, selected);
  const editor = useEditorTarget<TrackEditorTarget>(trackTargetKey);
  const { open, close } = editor;
  const playingRef = useRef(false);
  const onPlayingChange = useCallback((playing: boolean) => {
    playingRef.current = playing;
  }, []);
  return {
    current,
    select: setSelected,
    onPlayingChange,
    isPlaying: (track: MusicTrack) =>
      playingRef.current && current?.id === track.id,
    ref: editor.ref,
    target: editor.target,
    create: (world: string | null) => open({ kind: "new", world }),
    edit: (track: MusicTrack) => open({ kind: "edit", track }),
    /** A refused move may still have written: the list is read again. */
    close: () => {
      close();
      void music.refresh();
    },
    saved: (previous: MusicTrack | null, draft: TrackDraft) => {
      close();
      // Picked once the list holds it, so that playback does not stop between.
      void music.refresh().then(() => {
        if (previous) setSelected((s) => afterSave(s, previous, draft));
      });
    },
  };
}
