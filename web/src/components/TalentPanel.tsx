import type { Talent } from "@dm-display/shared";
import type { Deletion } from "../hooks/useDeletePrompt";
import type { EntryEditor } from "../hooks/useEntryEditor";
import { useEntryToasts } from "../hooks/useEntryToasts";
import { useCatalog } from "../i18n/useCatalog";
import type { RuleLookup } from "../utils/ruleLookup";
import type { TalentDraft } from "../utils/talentDraft";
import { EntryPanel, type EditorFrame } from "./EntryPanel";
import { TalentFields } from "./TalentFields";
import { TalentPreview } from "./TalentPreview";

/** What every talent editor takes, to edit or to create. */
export type TalentEditorFrameProps = EditorFrame & {
  ruleLookup: RuleLookup;
  /** The talent is saved: what lists it is stale, and the editor done. */
  onSaved: (talent: Talent) => void;
};

export const useTalentToasts = () =>
  useEntryToasts(useCatalog().tx.talentEditor, (talent: Talent) => talent.name);

type TalentPanelProps<E> = TalentEditorFrameProps & {
  title: string;
  /** The talent edited; null for a new one. */
  id: string | null;
  editor: EntryEditor<E, TalentDraft>;
  askDelete: Deletion["ask"] | null;
};

/** The side panel of one Custom talent's draft, with its live preview. */
export function TalentPanel<E>(p: TalentPanelProps<E>) {
  return (
    <EntryPanel
      {...p}
      french={(d) => d.nameFr}
      valid={() => true}
      ready={() => true}
      deleteBlocked={false}
      wide={false}
    >
      {(form) => (
        <>
          <TalentFields {...form} id={p.id} ruleLookup={p.ruleLookup} />
          <TalentPreview draft={form.draft} ruleLookup={p.ruleLookup} />
        </>
      )}
    </EntryPanel>
  );
}
