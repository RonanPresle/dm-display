import {
  extractYoutubeVideoId,
  type MusicTrack,
  type ValidationWarning,
} from "@dm-display/shared";
import { useMemo, useRef, useState, type Ref } from "react";
import type { Deletion } from "../hooks/useDeletePrompt";
import {
  useEntryEditor,
  useNewEntry,
  type Conflict,
} from "../hooks/useEntryEditor";
import { useToast } from "../hooks/useToast";
import { useCatalog } from "../i18n/useCatalog";
import type { Fetch } from "../utils/apiResponse";
import type { EditorState } from "../utils/editorState";
import type { EditorHandle } from "../utils/leavePrompt";
import {
  newTrackAccess,
  trackAccess,
  type TrackDraft,
} from "../utils/trackDraft";
import type { TrackEditorTarget } from "../utils/trackEditorTarget";
import { readOnlyLists } from "../utils/trackScope";
import { EntryPanel } from "./EntryPanel";
import { TrackFields } from "./TrackFields";
import { TrackListNotice } from "./TrackListNotice";

type FrameProps = {
  ref: Ref<EditorHandle>;
  worlds: readonly string[];
  /** The warnings of the track list, which make a scope read-only. */
  warnings: readonly ValidationWarning[];
  active: boolean;
  onClose: () => void;
  /** `previous` is the track edited, null for a new one. */
  onSaved: (previous: MusicTrack | null, saved: TrackDraft) => void;
  onDeleted: () => void;
  fetchFn?: Fetch;
};

type TrackPanelProps = FrameProps & {
  title: string;
  /** The scope the track is in, undefined for a new one. */
  source: string | null | undefined;
  state: EditorState<unknown, TrackDraft>;
  change: (part: Partial<TrackDraft>) => void;
  save: (draft: TrackDraft) => Promise<void>;
  dirty: boolean;
  conflict: Conflict | null;
  deletion: Deletion | null;
};

function TrackPanel(p: TrackPanelProps) {
  const draft = p.state.kind === "editing" ? p.state.draft : null;
  const scopes = [p.source, draft?.world].filter((w) => w !== undefined);
  const readOnly = readOnlyLists(scopes, p.warnings);
  const save = () => {
    if (!draft || extractYoutubeVideoId(draft.url) === null)
      return Promise.resolve();
    return p.save(draft);
  };
  return (
    <EntryPanel
      ref={p.ref}
      title={p.title}
      active={p.active}
      onClose={p.onClose}
      state={p.state}
      save={save}
      dirty={p.dirty}
      conflict={p.conflict}
      deletion={p.deletion && { ...p.deletion, blocked: readOnly.length > 0 }}
      french={(d) => d.title}
      ready={() => readOnly.length === 0}
      wide={false}
    >
      {(form) => (
        <>
          {readOnly.map((list) => (
            <TrackListNotice key={list.path} list={list} />
          ))}
          <TrackFields {...form} change={p.change} worlds={p.worlds} />
        </>
      )}
    </EntryPanel>
  );
}

/** Tells the shell, then the GM, that `saved` is on disk. */
function useTrackSaved(p: FrameProps, previous: MusicTrack | null) {
  const { tx } = useCatalog();
  const toast = useToast();
  const sentRef = useRef<TrackDraft | null>(null);
  const onSaved = () => {
    if (!sentRef.current) return;
    toast(tx.trackEditor.saved(sentRef.current.title.trim()));
    p.onSaved(previous, sentRef.current);
    p.onClose();
  };
  return { sentRef, onSaved };
}

function TrackEditor({
  track,
  isPlaying,
  ...p
}: FrameProps & { track: MusicTrack; isPlaying: () => boolean }) {
  const { tx } = useCatalog();
  const toast = useToast();
  const access = useMemo(() => trackAccess(track), [track]);
  const { sentRef, onSaved } = useTrackSaved(p, track);
  const onDeleted = () => {
    toast(tx.trackEditor.deleted(track.title));
    p.onDeleted();
    p.onClose();
  };
  const editor = useEntryEditor(access, onSaved, onDeleted, p.fetchFn);
  const deletion: Deletion = {
    ask: () =>
      Promise.resolve({
        ok: true,
        question: tx.trackEditor.confirmDelete(isPlaying()),
      }),
    confirm: () => void editor.remove(),
  };
  return (
    <TrackPanel
      {...p}
      {...editor}
      title={tx.trackEditor.titleEdit}
      source={track.world}
      save={(draft) => {
        sentRef.current = draft;
        return editor.save();
      }}
      deletion={editor.state.kind === "editing" ? deletion : null}
    />
  );
}

function NewTrackEditor({
  world,
  ...p
}: FrameProps & { world: string | null }) {
  const { tx } = useCatalog();
  // Taken once: the draft keeps what it was opened on.
  const [access] = useState(() => newTrackAccess(world));
  const { sentRef, onSaved } = useTrackSaved(p, null);
  const editor = useNewEntry(access, onSaved, p.fetchFn);
  return (
    <TrackPanel
      {...p}
      {...editor}
      title={tx.trackEditor.titleNew}
      source={undefined}
      save={(draft) => {
        sentRef.current = draft;
        return editor.save();
      }}
      deletion={null}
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
