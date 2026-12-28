import { pickText } from "@dm-display/shared";
import { useMemo, useState } from "react";
import { useEntryEditor } from "../hooks/useEntryEditor";
import { useToast } from "../hooks/useToast";
import { loadErrorText, translateError, type Catalog } from "../i18n/catalog";
import { useCatalog } from "../i18n/useCatalog";
import type { Fetch, Refusal } from "../utils/apiResponse";
import { savedMessage } from "../utils/editorState";
import type { RuleLookup } from "../utils/ruleLookup";
import { talentAccess } from "../utils/talentDraft";
import { EditorPanel, FieldError } from "./EditorPanel";
import { ResourceError } from "./ResourceError";
import { TalentFields } from "./TalentFields";
import { TalentPreview } from "./TalentPreview";

export type TalentEditorProps = {
  /** The Custom talent edited; give each one its own `key`. */
  id: string;
  ruleLookup: RuleLookup;
  /** False while the Talents Page is hidden: the draft stays. */
  active: boolean;
  onClose: () => void;
  /** The talent is saved: what lists it is stale, and the editor done. */
  onSaved: (id: string) => void;
  fetchFn?: Fetch;
};

/** The fields that show their own issues. */
const SHOWN = new Set(["name", "description"]);

/** What no field shows of a refusal: its other issues, else its reason. */
function formError(tx: Catalog, refusal: Refusal | null) {
  if (!refusal) return null;
  const { issues, error } = refusal;
  if (issues.length === 0) return loadErrorText(tx, error);
  const others = issues.filter((i) => !SHOWN.has(i.path.split("/")[1] ?? ""));
  return others.map((i) => translateError(tx, i.code, i.params)).join(" · ");
}

/** The side panel that edits one Custom talent, with its live preview. */
export function TalentEditor(p: TalentEditorProps) {
  const { tx, language } = useCatalog();
  const toast = useToast();
  const access = useMemo(() => talentAccess(p.id), [p.id]);
  const { state, change, save, dirty, conflict } = useEntryEditor(
    access,
    ({ entry, warnings }) => {
      const name = pickText(entry.name, language).text;
      toast(savedMessage(tx, tx.talentEditor.saved(name), warnings));
      p.onSaved(entry.id);
    },
    p.fetchFn,
  );
  const [tried, setTried] = useState(false);
  const editing = state.kind === "editing" ? state : null;
  const nameMissing = tried && editing?.draft.nameFr.trim() === "";
  const onSave = () => {
    setTried(true);
    if (editing?.draft.nameFr.trim()) void save();
  };
  const error = formError(tx, editing?.refusal ?? null);

  return (
    <EditorPanel
      title={tx.talentEditor.title}
      active={p.active}
      onClose={p.onClose}
      onSave={onSave}
      canSave={editing !== null && !editing.saving}
      dirty={dirty}
      error={error && <FieldError message={error} />}
      conflict={conflict}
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
            change={change}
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
