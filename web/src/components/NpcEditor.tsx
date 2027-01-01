import type { Npc } from "@dm-display/shared";
import { useMemo, useState } from "react";
import type { Deletion } from "../hooks/useDeletePrompt";
import {
  useEntryEditor,
  useNewEntry,
  type EntryEditor,
} from "../hooks/useEntryEditor";
import { useEntryToasts } from "../hooks/useEntryToasts";
import { useUsageQuestion } from "../hooks/useUsageQuestion";
import { useCatalog } from "../i18n/useCatalog";
import type { Fetch } from "../utils/apiResponse";
import type { RuleLookup } from "../utils/ruleLookup";
import { createdNpc, npcId, parseNpcId } from "../api/client";
import { newNpcAccess, npcAccess, type NpcDraft } from "../utils/npcDraft";
import { npcTargetKey, type NpcEditorTarget } from "../utils/npcEditorTarget";
import { labelledRefusal } from "../utils/npcIssues";
import type { UsageSources } from "../utils/usageSources";
import { EntryPanel, type EditorFrame } from "./EntryPanel";
import { NpcFields, type NpcFieldsProps } from "./NpcFields";
import { NpcListFields } from "./NpcListFields";
import { PageEditor } from "./PageEditor";

/** What every NPC editor takes, to edit or to create. */
export type NpcEditorFrameProps = EditorFrame & {
  worlds: readonly string[];
  ruleLookup: RuleLookup;
  /** The NPC is saved under `id`: what lists it is stale. */
  onSaved: (id: string) => void;
  fetchFn?: Fetch;
};

/** What editing a saved NPC takes, besides the frame. */
type NpcSavedProps = {
  /** The NPC `from` is now `to`, in another World: its Combatants follow. */
  onMoved: (from: string, to: string) => void;
  /** Where its Combatants and the Scenarios citing it are found. */
  usage: UsageSources;
  /** The NPC `id` is deleted: its Combatants and what lists it are stale. */
  onDeleted: (id: string) => void;
};

type NpcEditorSlotProps = NpcEditorFrameProps &
  NpcSavedProps & {
    /** None keeps the editor closed. */
    target: NpcEditorTarget | null;
  };

/** The NPC editor over the PNJ Page. */
export function NpcEditorSlot({
  target,
  usage,
  onDeleted,
  onMoved,
  ...p
}: NpcEditorSlotProps) {
  if (target === null) return null;
  const key = npcTargetKey(target);
  return (
    <PageEditor active={p.active}>
      {target.kind === "edit" ? (
        <NpcEditor
          key={key}
          {...p}
          usage={usage}
          onDeleted={onDeleted}
          onMoved={onMoved}
          id={target.id}
        />
      ) : (
        <NewNpcEditor key={key} {...p} initial={target.initial} />
      )}
    </PageEditor>
  );
}

const useNpcToasts = () =>
  useEntryToasts(useCatalog().tx.npcEditor, (npc: Npc) => npc.name);

export type NpcEditorProps = NpcEditorFrameProps &
  NpcSavedProps & {
    /** The NPC edited, `<world>/<stem>`; give each one its own `key`. */
    id: string;
  };

/** The editor of an existing NPC. */
export function NpcEditor(p: NpcEditorProps) {
  const { tx } = useCatalog();
  const toasts = useNpcToasts();
  const { world, stem } = parseNpcId(p.id);
  const access = useMemo(() => npcAccess({ world, stem }), [world, stem]);
  const editor = useEntryEditor(
    access,
    {
      onSaved: (saved, { response }) => {
        toasts.saved(saved);
        // Only a move creates a file.
        const to = createdNpc(response);
        if (to) p.onMoved(p.id, npcId(to));
        else p.onSaved(p.id);
      },
      onStale: p.onStale,
      onDeleted: (npc) => {
        toasts.deleted(npc);
        p.onDeleted(p.id);
      },
    },
    p.fetchFn,
  );
  const askDelete = useUsageQuestion(
    { type: "npcs", npc: { id: p.id, world, filename: `${stem}.json` } },
    p.usage,
    ({ uses, links }) =>
      tx.npcEditor.confirmDelete(uses.combatants, links.scenarios),
    p.fetchFn,
  );
  return (
    <NpcPanel
      {...p}
      editor={editor}
      askDelete={askDelete}
      saved={{ world, stem }}
      title={tx.npcEditor.title}
    />
  );
}

export type NewNpcEditorProps = NpcEditorFrameProps & {
  /** The draft it opens on: blank, or a duplicate's. */
  initial: NpcDraft;
};

/** The editor that creates an NPC. */
export function NewNpcEditor(p: NewNpcEditorProps) {
  const { tx } = useCatalog();
  // The draft is taken once: a refresh of the source leaves it alone.
  const [access] = useState(() => newNpcAccess(p.initial));
  const toasts = useNpcToasts();
  const editor = useNewEntry(
    access,
    {
      onSaved: (saved, { response }) => {
        toasts.saved(saved);
        const made = createdNpc(response);
        p.onSaved(made ? npcId(made) : "");
      },
      onStale: p.onStale,
    },
    p.fetchFn,
  );
  return (
    <NpcPanel
      {...p}
      editor={editor}
      askDelete={null}
      saved={null}
      title={tx.npcEditor.titleNew}
    />
  );
}

type NpcPanelProps<E> = NpcEditorFrameProps & {
  title: string;
  saved: NpcFieldsProps["saved"];
  editor: EntryEditor<E, NpcDraft>;
  askDelete: Deletion["ask"] | null;
};

/** The side panel of one NPC's draft. */
function NpcPanel<E>(p: NpcPanelProps<E>) {
  const { tx } = useCatalog();
  const { state } = p.editor;
  const named =
    state.kind === "editing"
      ? {
          ...state,
          refusal: labelledRefusal(tx, state.refusal, state.draft),
        }
      : state;
  return (
    <EntryPanel
      {...p}
      editor={{ ...p.editor, state: named }}
      wide
      french={(d) => d.name.fr}
      valid={() => true}
      ready={() => true}
      deleteBlocked={false}
    >
      {(form) => (
        <>
          <NpcFields
            {...form}
            worlds={p.worlds}
            saved={p.saved}
            fetchFn={p.fetchFn ?? globalThis.fetch}
          />
          <NpcListFields
            draft={form.draft}
            change={form.change}
            ruleLookup={p.ruleLookup}
          />
        </>
      )}
    </EntryPanel>
  );
}
