import type { TalentRecord } from "@dm-display/shared";
import { useState } from "react";
import { useNewEntry } from "../hooks/useEntryEditor";
import { useCatalog } from "../i18n/useCatalog";
import type { Fetch } from "../utils/apiResponse";
import { newTalentAccess } from "../utils/talentDraft";
import {
  TalentPanel,
  useTalentSaved,
  type TalentEditorFrameProps,
} from "./TalentPanel";

export type NewTalentEditorProps = TalentEditorFrameProps & {
  /** The talent duplicated, null for a blank one; give each its own `key`. */
  source: TalentRecord | null;
  fetchFn?: Fetch;
};

/** The editor that creates a Custom talent, blank or from a duplicate. */
export function NewTalentEditor(p: NewTalentEditorProps) {
  const { tx } = useCatalog();
  // The draft is taken once: a refresh of the source leaves it alone.
  const [access] = useState(() => newTalentAccess(p.source));
  const editor = useNewEntry(access, useTalentSaved(p.onSaved), p.fetchFn);
  return (
    <TalentPanel
      {...p}
      {...editor}
      id={null}
      deletion={null}
      title={tx.talentEditor.titleNew}
    />
  );
}
