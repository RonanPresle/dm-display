import type { MusicTrack, TrackScope } from "@dm-display/shared";
import { useRef, useState } from "react";
import type { PlayerHandle } from "../components/MusicPlayer";
import type { TrackDraft } from "../utils/trackDraft";
import {
  trackTargetKey,
  type TrackEditorTarget,
} from "../utils/trackEditorTarget";
import { resolveCurrentTrack } from "../utils/currentTrack";
import { afterSave } from "../utils/trackSelection";
import { useEditorTarget } from "./useEditorTarget";

/**
 * The playing track and the track editor, which each change the other;
 * `refresh` reloads what a write makes stale.
 */
export function useTrackEditor(
  tracks: MusicTrack[],
  refresh: () => Promise<void>,
) {
  const [selected, setSelected] = useState<MusicTrack | null>(null);
  const current = resolveCurrentTrack(tracks, selected);
  const editor = useEditorTarget<TrackEditorTarget>(trackTargetKey);
  const { open, close } = editor;
  const playerRef = useRef<PlayerHandle>(null);
  return {
    current,
    select: setSelected,
    playerRef,
    create: (world: TrackScope) => open({ kind: "new", world }),
    edit: (track: MusicTrack) => open({ kind: "edit", track }),
    /** What the editor's slot takes. */
    slot: {
      ref: editor.ref,
      target: editor.target,
      isPlaying: (track: MusicTrack) =>
        current?.id === track.id && playerRef.current?.isPlaying() === true,
      onClose: close,
      onStale: () => void refresh(),
      onDeleted: () => {
        close();
        void refresh();
      },
      onSaved: (previous: MusicTrack | null, draft: TrackDraft) => {
        close();
        // Picked once the list holds it, so that playback does not stop between.
        void refresh().then(() => {
          if (previous) setSelected((s) => afterSave(s, previous, draft));
        });
      },
    },
  };
}
