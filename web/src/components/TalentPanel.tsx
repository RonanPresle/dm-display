import { pickText, type Talent } from "@dm-display/shared";
import type { Ref } from "react";
import type { Deletion } from "../hooks/useDeletePrompt";
import type { Conflict, EntryBody } from "../hooks/useEntryEditor";
import { useToast } from "../hooks/useToast";
import { useCatalog } from "../i18n/useCatalog";
import { savedMessage, type EditorState } from "../utils/editorState";
import type { EditorHandle } from "../utils/leavePrompt";
import type { RuleLookup } from "../utils/ruleLookup";
import type { TalentDraft } from "../utils/talentDraft";
import { EntryPanel } from "./EntryPanel";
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
  return (
    <EntryPanel {...p} wide={false} french={(d) => d.nameFr} ready={() => true}>
      {(form) => (
        <>
          <TalentFields
            {...form}
            id={p.id}
            change={p.change}
            ruleLookup={p.ruleLookup}
          />
          <TalentPreview draft={form.draft} ruleLookup={p.ruleLookup} />
        </>
      )}
    </EntryPanel>
  );
}
