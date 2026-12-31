import { pickText, totalLinks, type Talent } from "@dm-display/shared";
import { useMemo } from "react";
import { useEntryEditor } from "../hooks/useEntryEditor";
import { useToast } from "../hooks/useToast";
import { useUsageQuestion } from "../hooks/useUsageQuestion";
import { useCatalog } from "../i18n/useCatalog";
import type { Fetch } from "../utils/apiResponse";
import { talentAccess } from "../utils/talentDraft";
import type { UsageSources } from "../utils/usageSources";
import {
  TalentPanel,
  useTalentSaved,
  type TalentEditorFrameProps,
} from "./TalentPanel";

export type TalentEditorProps = TalentEditorFrameProps & {
  /** The Custom talent edited; give each one its own `key`. */
  id: string;
  /** What may use or cite the talent, but the Scenarios. */
  usage: UsageSources;
  /** The talent is gone: what lists it is stale, and the editor done. */
  onDeleted: () => void;
  fetchFn?: Fetch;
};

/** The editor of an existing Custom talent. */
export function TalentEditor(p: TalentEditorProps) {
  const { tx, language } = useCatalog();
  const toast = useToast();
  const access = useMemo(() => talentAccess(p.id), [p.id]);
  const onDeleted = (talent: Talent) => {
    toast(tx.talentEditor.deleted(pickText(talent.name, language).text));
    p.onDeleted();
  };
  const editor = useEntryEditor(
    access,
    useTalentSaved(p.onSaved),
    onDeleted,
    p.fetchFn,
  );
  const ask = useUsageQuestion(
    { type: "talents", id: p.id },
    p.usage,
    ({ uses, links }) =>
      tx.talentEditor.confirmDelete(uses.npcs, totalLinks(links)),
    p.fetchFn,
  );
  const deletion = { ask, confirm: () => void editor.remove() };
  return (
    <TalentPanel
      {...p}
      {...editor}
      deletion={editor.state.kind === "editing" ? deletion : null}
      title={tx.talentEditor.title}
    />
  );
}
