import { useState, type ReactNode, type Ref } from "react";
import type { Deletion } from "../hooks/useDeletePrompt";
import type { Conflict, EntryEditor } from "../hooks/useEntryEditor";
import { loadErrorText } from "../i18n/catalog";
import { useCatalog } from "../i18n/useCatalog";
import type { Refusal } from "../utils/apiResponse";
import { formError } from "../utils/editorState";
import type { EditorHandle } from "../utils/leavePrompt";
import { EditorPanel, FieldError } from "./EditorPanel";
import { ResourceError } from "./ResourceError";

/** What a draft's form is given. */
type EntryForm<D> = {
  draft: D;
  change: (part: Partial<D>) => void;
  refusal: Refusal | null;
  /** A save was asked. */
  tried: boolean;
  /** The French name or title is blank and a save was asked. */
  nameMissing: boolean;
};

/** What the shell gives every editor. */
export type EditorFrame = {
  ref: Ref<EditorHandle>;
  /** False while its Page is hidden: Escape then leaves it alone. */
  active: boolean;
  onClose: () => void;
  /** The lists may be stale though nothing was saved (see `WriteEvents`). */
  onStale: () => void;
};

type EntryPanelProps<E, D> = Omit<EditorFrame, "onStale"> & {
  title: string;
  editor: EntryEditor<E, D>;
  /** Words what a delete breaks; null for an entry that does not exist yet. */
  askDelete: Deletion["ask"] | null;
  /** The entry cannot be deleted as things stand. */
  deleteBlocked: boolean;
  /** The draft's French name or title, which a save needs. */
  french: (draft: D) => string;
  /** What else a save needs; the form says what is wrong once it was asked. */
  valid: (draft: D) => boolean;
  /** Whether a save can be asked at all: Save is disabled until then. */
  ready: (draft: D) => boolean;
  wide: boolean;
  /** The form and the preview, once there is a draft. */
  children: (form: EntryForm<D>) => ReactNode;
};

/** Save and Overwrite, which both send the draft only once it passes. */
function useCheckedSends<E, D>(
  editor: EntryEditor<E, D>,
  valid: (draft: D) => boolean,
) {
  const [tried, setTried] = useState(false);
  const { state, conflict } = editor;
  const submit = (send: () => void) => {
    setTried(true);
    if (state.kind === "editing" && valid(state.draft)) send();
  };
  const checked: Conflict | null =
    conflict?.write === "save"
      ? { ...conflict, overwrite: () => submit(conflict.overwrite) }
      : conflict;
  return {
    tried,
    save: () => submit(() => void editor.save()),
    conflict: checked,
  };
}

/** The Delete of an entry that exists, once it is open. */
function deletionOf<E, D>(
  { state, remove }: EntryEditor<E, D>,
  ask: Deletion["ask"] | null,
  blocked: boolean,
): Deletion | null {
  if (state.kind !== "editing" || !ask || !remove) return null;
  return { ask, confirm: () => void remove(), blocked };
}

/** The side panel of one entry's draft, which needs its French name. */
export function EntryPanel<E, D>(p: EntryPanelProps<E, D>) {
  const { tx } = useCatalog();
  const { editor } = p;
  const { state } = editor;
  const named = (draft: D) => p.french(draft).trim() !== "";
  const { tried, save, conflict } = useCheckedSends(
    editor,
    (draft) => named(draft) && p.valid(draft),
  );
  const editing = state.kind === "editing" ? state : null;
  const error = formError(tx, editing?.refusal ?? null);

  return (
    <EditorPanel
      ref={p.ref}
      title={p.title}
      active={p.active}
      wide={p.wide}
      onClose={p.onClose}
      onSave={save}
      canSave={editing !== null && !editing.saving && p.ready(editing.draft)}
      saving={editing?.saving ?? false}
      dirty={editor.dirty}
      error={error && <FieldError message={error} />}
      conflict={conflict}
      deletion={deletionOf(editor, p.askDelete, p.deleteBlocked)}
    >
      {state.kind === "loading" && <output>{tx.dataDir.loading}</output>}
      {state.kind === "loadFailed" && (
        <ResourceError message={loadErrorText(tx, state.error)} />
      )}
      {editing &&
        p.children({
          draft: editing.draft,
          change: editor.change,
          refusal: editing.refusal,
          nameMissing: tried && !named(editing.draft),
          tried,
        })}
    </EditorPanel>
  );
}
