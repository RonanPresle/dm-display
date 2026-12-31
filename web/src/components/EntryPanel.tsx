import { useState, type ReactNode, type Ref } from "react";
import type { Deletion } from "../hooks/useDeletePrompt";
import type { Conflict } from "../hooks/useEntryEditor";
import { loadErrorText } from "../i18n/catalog";
import { useCatalog } from "../i18n/useCatalog";
import type { Refusal } from "../utils/apiResponse";
import { formError, type EditorState } from "../utils/editorState";
import type { EditorHandle } from "../utils/leavePrompt";
import { EditorPanel, FieldError } from "./EditorPanel";
import { ResourceError } from "./ResourceError";

/** What a draft's form is given. */
type EntryForm<D> = {
  draft: D;
  refusal: Refusal | null;
  /** The French name is blank and a save was asked. */
  nameMissing: boolean;
};

type EntryPanelProps<D> = {
  ref: Ref<EditorHandle>;
  title: string;
  active: boolean;
  onClose: () => void;
  state: EditorState<unknown, D>;
  save: () => Promise<void>;
  dirty: boolean;
  conflict: Conflict | null;
  /** Null for an entry that does not exist yet. */
  deletion: Deletion | null;
  /** Whether the draft holds all a save needs, besides its name. */
  ready: (draft: D) => boolean;
  /** The form and the preview, once there is a draft. */
  children: (form: EntryForm<D>) => ReactNode;
};

/** The side panel of one Custom entry's draft, which needs a French name. */
export function EntryPanel<D extends { nameFr: string }>(
  p: EntryPanelProps<D>,
) {
  const { tx } = useCatalog();
  const { state } = p;
  const [tried, setTried] = useState(false);
  const editing = state.kind === "editing" ? state : null;
  const nameMissing = tried && editing?.draft.nameFr.trim() === "";
  const onSave = () => {
    setTried(true);
    if (editing?.draft.nameFr.trim()) void p.save();
  };
  const error = formError(tx, editing?.refusal ?? null);

  return (
    <EditorPanel
      ref={p.ref}
      title={p.title}
      active={p.active}
      onClose={p.onClose}
      onSave={onSave}
      canSave={editing !== null && !editing.saving && p.ready(editing.draft)}
      saving={editing?.saving ?? false}
      dirty={p.dirty}
      error={error && <FieldError message={error} />}
      conflict={p.conflict}
      deletion={p.deletion}
    >
      {state.kind === "loading" && <output>{tx.dataDir.loading}</output>}
      {state.kind === "loadFailed" && (
        <ResourceError message={loadErrorText(tx, state.error)} />
      )}
      {editing &&
        p.children({
          draft: editing.draft,
          refusal: editing.refusal,
          nameMissing,
        })}
    </EditorPanel>
  );
}
