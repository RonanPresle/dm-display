import {
  extractYoutubeVideoId,
  type MusicTrack,
  type TrackScope,
  type ValidationWarning,
} from "@dm-display/shared";
import { useMemo, useState } from "react";
import type { Deletion } from "../hooks/useDeletePrompt";
import {
  useEntryEditor,
  useNewEntry,
  type EntryEditor,
  type Sent,
} from "../hooks/useEntryEditor";
import { useToast } from "../hooks/useToast";
import { useCatalog } from "../i18n/useCatalog";
import type { Fetch } from "../utils/apiResponse";
import {
  newTrackAccess,
  trackAccess,
  type TrackDraft,
} from "../utils/trackDraft";
import type { TrackEditorTarget } from "../utils/trackEditorTarget";
import { readOnlyLists } from "../utils/trackScope";
import { EntryPanel, type EditorFrame } from "./EntryPanel";
import { TrackFields } from "./TrackFields";
import { TrackListNotice } from "./TrackListNotice";

type FrameProps = EditorFrame & {
  worlds: readonly string[];
  /** The warnings of the track list, which make a scope read-only. */
  warnings: readonly ValidationWarning[];
  /** `previous` is the track edited, null for a new one. The shell closes. */
  onSaved: (previous: MusicTrack | null, saved: TrackDraft) => void;
  onDeleted: () => void;
  fetchFn?: Fetch;
};

type TrackPanelProps<E> = FrameProps & {
  title: string;
  /** The scope the track is in, undefined for a new one. */
  source: TrackScope | undefined;
  editor: EntryEditor<E, TrackDraft>;
  askDelete: Deletion["ask"] | null;
};

function TrackPanel<E>(p: TrackPanelProps<E>) {
  const { state } = p.editor;
  const draft = state.kind === "editing" ? state.draft : null;
  const scopes = [p.source, draft?.world].filter((w) => w !== undefined);
  const readOnly = readOnlyLists(scopes, p.warnings);
  return (
    <EntryPanel
      {...p}
      deleteBlocked={readOnly.length > 0}
      french={(d) => d.title}
      valid={(d) => extractYoutubeVideoId(d.url) !== null}
      ready={() => readOnly.length === 0}
      wide={false}
    >
      {(form) => (
        <>
          {readOnly.map((list) => (
            <TrackListNotice key={list.path} list={list} />
          ))}
          <TrackFields {...form} worlds={p.worlds} />
        </>
      )}
    </EntryPanel>
  );
}

/** Tells the shell, then the GM, that the draft sent is on disk. */
function useTrackSaved(p: FrameProps, previous: MusicTrack | null) {
  const { tx } = useCatalog();
  const toast = useToast();
  return (_: unknown, { draft }: Sent<TrackDraft>) => {
    toast(tx.trackEditor.saved(draft.title.trim()));
    p.onSaved(previous, draft);
  };
}

function TrackEditor({
  track,
  isPlaying,
  ...p
}: FrameProps & { track: MusicTrack; isPlaying: () => boolean }) {
  const { tx } = useCatalog();
  const toast = useToast();
  const access = useMemo(() => trackAccess(track), [track]);
  const editor = useEntryEditor(
    access,
    {
      onSaved: useTrackSaved(p, track),
      onStale: p.onStale,
      onDeleted: () => {
        toast(tx.trackEditor.deleted(track.title));
        p.onDeleted();
      },
    },
    p.fetchFn,
  );
  return (
    <TrackPanel
      {...p}
      editor={editor}
      title={tx.trackEditor.titleEdit}
      source={track.world}
      askDelete={() =>
        Promise.resolve({
          ok: true,
          question: tx.trackEditor.confirmDelete(isPlaying()),
        })
      }
    />
  );
}

function NewTrackEditor({ world, ...p }: FrameProps & { world: TrackScope }) {
  const { tx } = useCatalog();
  // Taken once: the draft keeps what it was opened on.
  const [access] = useState(() => newTrackAccess(world));
  const editor = useNewEntry(
    access,
    { onSaved: useTrackSaved(p, null), onStale: p.onStale },
    p.fetchFn,
  );
  return (
    <TrackPanel
      {...p}
      editor={editor}
      title={tx.trackEditor.titleNew}
      source={undefined}
      askDelete={null}
    />
  );
}

/** The track editor over the Pages; no target keeps it closed. */
export function TrackEditorSlot({
  target,
  isPlaying,
  ...p
}: FrameProps & {
  target: TrackEditorTarget | null;
  /** Whether the track edited is being played. */
  isPlaying: (track: MusicTrack) => boolean;
}) {
  if (target === null) return null;
  if (target.kind === "new")
    return <NewTrackEditor key="new" world={target.world} {...p} />;
  const { track } = target;
  return (
    <TrackEditor
      key={track.id}
      track={track}
      isPlaying={() => isPlaying(track)}
      {...p}
    />
  );
}
