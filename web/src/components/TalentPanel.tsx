import { pickText, type Talent } from "@dm-display/shared";
import { useState, type Ref } from "react";
import type { Deletion } from "../hooks/useDeletePrompt";
import type { Conflict, EntryBody } from "../hooks/useEntryEditor";
import { useToast } from "../hooks/useToast";
import { loadErrorText, translateError, type Catalog } from "../i18n/catalog";
import { useCatalog } from "../i18n/useCatalog";
import type { Refusal } from "../utils/apiResponse";
import { savedMessage, type EditorState } from "../utils/editorState";
import type { EditorHandle } from "../utils/leavePrompt";
import type { RuleLookup } from "../utils/ruleLookup";
import { talentIssues, type TalentDraft } from "../utils/talentDraft";
import { EditorPanel, FieldError } from "./EditorPanel";
import { ResourceError } from "./ResourceError";
import { TalentFields } from "./TalentFields";
import { TalentPreview } from "./TalentPreview";

/** What every talent editor takes, to edit or to create. */
export type TalentEditorFrameProps = {
  ref: Ref<EditorHandle>;
  ruleLookup: RuleLookup;
  /** False while the Talents Page is hidden: the draft stays. */
  active: boolean;
  onClose: () => void;
  /** The talent is saved: what lists it is stale, and the editor done. */
  onSaved: (id: string) => void;
};

/** The Toast of a saved talent, then the editor is done. */
export function useTalentSaved(onSaved: (id: string) => void) {
  const { tx, language } = useCatalog();
  const toast = useToast();
  return ({ entry, warnings }: EntryBody<Talent>) => {
    const name = pickText(entry.name, language).text;
    toast(savedMessage(tx, tx.talentEditor.saved(name), warnings));
    onSaved(entry.id);
  };
}

/** What no field shows of a refusal: its other issues, else its reason. */
function formError(tx: Catalog, refusal: Refusal | null) {
  if (!refusal) return null;
  if (refusal.issues.length === 0) return loadErrorText(tx, refusal.error);
  const { others } = talentIssues(refusal);
  return others.map((i) => translateError(tx, i.code, i.params)).join(" · ");
}

type TalentPanelProps = Omit<TalentEditorFrameProps, "onSaved"> & {
  title: string;
  /** The talent edited; null for a new one. */
  id: string | null;
  state: EditorState<unknown, TalentDraft>;
  change: (part: Partial<TalentDraft>) => void;
  save: () => Promise<void>;
  dirty: boolean;
  conflict: Conflict | null;
  /** Null for a talent that does not exist yet. */
  deletion: Deletion | null;
};

/** The side panel of one Custom talent's draft, with its live preview. */
export function TalentPanel(p: TalentPanelProps) {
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
      canSave={editing !== null && !editing.saving}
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
      {editing && (
        <>
          <TalentFields
            id={p.id}
            draft={editing.draft}
            change={p.change}
            refusal={editing.refusal}
            nameMissing={nameMissing}
            ruleLookup={p.ruleLookup}
          />
          <TalentPreview draft={editing.draft} ruleLookup={p.ruleLookup} />
        </>
      )}
    </EditorPanel>
  );
}
