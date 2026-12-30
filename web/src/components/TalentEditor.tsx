import { useMemo } from "react";
import { useEntryEditor } from "../hooks/useEntryEditor";
import { useCatalog } from "../i18n/useCatalog";
import type { Fetch } from "../utils/apiResponse";
import { talentAccess } from "../utils/talentDraft";
import {
  TalentPanel,
  useTalentSaved,
  type TalentEditorFrameProps,
} from "./TalentPanel";

export type TalentEditorProps = TalentEditorFrameProps & {
  /** The Custom talent edited; give each one its own `key`. */
  id: string;
  fetchFn?: Fetch;
};

/** The editor of an existing Custom talent. */
export function TalentEditor(p: TalentEditorProps) {
  const { tx } = useCatalog();
  const access = useMemo(() => talentAccess(p.id), [p.id]);
  const editor = useEntryEditor(
    access,
    useTalentSaved(p.onSaved),
    // No delete button yet; a deleted talent leaves its lists stale too.
    () => p.onSaved(p.id),
    p.fetchFn,
  );
  return <TalentPanel {...p} {...editor} title={tx.talentEditor.title} />;
}
