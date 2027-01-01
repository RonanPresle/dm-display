import { totalLinks } from "@dm-display/shared";
import { useMemo } from "react";
import { useEntryEditor } from "../hooks/useEntryEditor";
import { useUsageQuestion } from "../hooks/useUsageQuestion";
import { useCatalog } from "../i18n/useCatalog";
import type { Fetch } from "../utils/apiResponse";
import { talentAccess } from "../utils/talentDraft";
import {
  targetKey,
  type TalentEditorTarget,
} from "../utils/talentEditorTarget";
import type { UsageSources } from "../utils/usageSources";
import { NewTalentEditor } from "./NewTalentEditor";
import { PageEditor } from "./PageEditor";
import {
  TalentPanel,
  useTalentToasts,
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
  const { tx } = useCatalog();
  const toasts = useTalentToasts();
  const access = useMemo(() => talentAccess(p.id), [p.id]);
  const editor = useEntryEditor(
    access,
    {
      onSaved: (saved) => {
        toasts.saved(saved);
        p.onSaved(saved.entry.id);
      },
      onStale: p.onStale,
      onDeleted: (talent) => {
        toasts.deleted(talent);
        p.onDeleted();
      },
    },
    p.fetchFn,
  );
  const askDelete = useUsageQuestion(
    { type: "talents", id: p.id },
    p.usage,
    ({ uses, links }) =>
      tx.talentEditor.confirmDelete(uses.npcs, totalLinks(links)),
    p.fetchFn,
  );
  return (
    <TalentPanel
      {...p}
      editor={editor}
      askDelete={askDelete}
      title={tx.talentEditor.title}
    />
  );
}

type TalentEditorSlotProps = Omit<TalentEditorProps, "id" | "fetchFn"> & {
  /** None keeps the editor closed. */
  target: TalentEditorTarget | null;
};

/** The talent editor over its Page. */
export function TalentEditorSlot({ target, ...p }: TalentEditorSlotProps) {
  if (target === null) return null;
  const key = targetKey(target);
  return (
    <PageEditor active={p.active}>
      {target.kind === "edit" ? (
        <TalentEditor key={key} id={target.id} {...p} />
      ) : (
        <NewTalentEditor key={key} source={target.source} {...p} />
      )}
    </PageEditor>
  );
}
