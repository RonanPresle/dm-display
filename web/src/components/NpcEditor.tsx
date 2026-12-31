import { pickText, type Npc } from "@dm-display/shared";
import { useMemo, useState, type Ref } from "react";
import {
  useEntryEditor,
  useNewEntry,
  type Conflict,
  type EntryBody,
} from "../hooks/useEntryEditor";
import type { Deletion } from "../hooks/useDeletePrompt";
import { useToast } from "../hooks/useToast";
import { useUsageQuestion } from "../hooks/useUsageQuestion";
import { useCatalog } from "../i18n/useCatalog";
import type { Fetch } from "../utils/apiResponse";
import { savedMessage, type EditorState } from "../utils/editorState";
import type { EditorHandle } from "../utils/leavePrompt";
import type { RuleLookup } from "../utils/ruleLookup";
import { createdNpc, npcId, parseNpcId } from "../api/client";
import { newNpcAccess, npcAccess, type NpcDraft } from "../utils/npcDraft";
import { npcTargetKey, type NpcEditorTarget } from "../utils/npcEditorTarget";
import { labelledRefusal } from "../utils/npcIssues";
import type { UsageSources } from "../utils/usageSources";
import { EntryPanel } from "./EntryPanel";
import { NpcFields, type NpcFieldsProps } from "./NpcFields";
import { NpcListFields } from "./NpcListFields";

/** What every NPC editor takes, to edit or to create. */
export type NpcEditorFrameProps = {
  ref: Ref<EditorHandle>;
  worlds: readonly string[];
  ruleLookup: RuleLookup;
  /** False while the PNJ Page is hidden: the draft stays. */
  active: boolean;
  onClose: () => void;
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

/** The NPC editor over the PNJ Page, hidden with it so the draft stays. */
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
    <div
      className="contents"
      inert={!p.active}
      style={{ visibility: p.active ? "visible" : "hidden" }}
    >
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
    </div>
  );
}

/** The Toast of a saved NPC. */
function useSavedToast() {
  const { tx, language } = useCatalog();
  const toast = useToast();
  return ({ entry, warnings }: EntryBody<Npc>) => {
    const name = pickText(entry.name, language).text;
    toast(savedMessage(tx, tx.npcEditor.saved(name), warnings));
  };
}

export type NpcEditorProps = NpcEditorFrameProps &
  NpcSavedProps & {
    /** The NPC edited, `<world>/<stem>`; give each one its own `key`. */
    id: string;
  };

/** The editor of an existing NPC. */
export function NpcEditor(p: NpcEditorProps) {
  const { tx, language } = useCatalog();
  const showToast = useToast();
  const { world, stem } = parseNpcId(p.id);
  const access = useMemo(() => npcAccess({ world, stem }), [world, stem]);
  const toast = useSavedToast();
  const onSaved = (saved: EntryBody<Npc>, response: Response) => {
    toast(saved);
    // Only a move creates a file.
    const to = createdNpc(response);
    if (to) p.onMoved(p.id, npcId(to));
    else p.onSaved(p.id);
  };
  const onDeleted = (npc: Npc) => {
    showToast(tx.npcEditor.deleted(pickText(npc.name, language).text));
    p.onDeleted(p.id);
  };
  const editor = useEntryEditor(access, onSaved, onDeleted, p.fetchFn);
  const ask = useUsageQuestion(
    { type: "npcs", npc: { id: p.id, world, filename: `${stem}.json` } },
    p.usage,
    ({ uses, links }) =>
      tx.npcEditor.confirmDelete(uses.combatants, links.scenarios),
    p.fetchFn,
  );
  const deletion = { ask, confirm: () => void editor.remove() };
  return (
    <NpcPanel
      {...p}
      {...editor}
      deletion={editor.state.kind === "editing" ? deletion : null}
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
  const toast = useSavedToast();
  const editor = useNewEntry(
    access,
    (saved, response) => {
      toast(saved);
      const made = createdNpc(response);
      p.onSaved(made ? npcId(made) : "");
    },
    p.fetchFn,
  );
  return (
    <NpcPanel
      {...p}
      {...editor}
      deletion={null}
      saved={null}
      title={tx.npcEditor.titleNew}
    />
  );
}

type NpcPanelProps = NpcEditorFrameProps & {
  title: string;
  saved: NpcFieldsProps["saved"];
  state: EditorState<unknown, NpcDraft>;
  change: (part: Partial<NpcDraft>) => void;
  save: () => Promise<void>;
  dirty: boolean;
  conflict: Conflict | null;
  /** Null for an NPC that does not exist yet. */
  deletion: Deletion | null;
};

/** The side panel of one NPC's draft. */
function NpcPanel(p: NpcPanelProps) {
  const { tx } = useCatalog();
  const { state } = p;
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
      state={named}
      wide
      french={(d) => d.name.fr}
      ready={() => true}
    >
      {(form) => (
        <>
          <NpcFields
            {...form}
            change={p.change}
            worlds={p.worlds}
            saved={p.saved}
            fetchFn={p.fetchFn ?? globalThis.fetch}
          />
          <NpcListFields
            draft={form.draft}
            change={p.change}
            ruleLookup={p.ruleLookup}
          />
        </>
      )}
    </EntryPanel>
  );
}
