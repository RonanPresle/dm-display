import { pickText, type Npc } from "@dm-display/shared";
import { useMemo, useState, type Ref } from "react";
import {
  useEntryEditor,
  useNewEntry,
  type Conflict,
  type EntryBody,
} from "../hooks/useEntryEditor";
import { useToast } from "../hooks/useToast";
import { useCatalog } from "../i18n/useCatalog";
import type { Fetch } from "../utils/apiResponse";
import { savedMessage, type EditorState } from "../utils/editorState";
import type { EditorHandle } from "../utils/leavePrompt";
import type { RuleLookup } from "../utils/ruleLookup";
import {
  createdStem,
  newNpcAccess,
  npcAccess,
  type NpcDraft,
} from "../utils/npcDraft";
import { npcTargetKey, type NpcEditorTarget } from "../utils/npcEditorTarget";
import { EntryPanel } from "./EntryPanel";
import { NpcFields } from "./NpcFields";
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

type NpcEditorSlotProps = NpcEditorFrameProps & {
  /** None keeps the editor closed. */
  target: NpcEditorTarget | null;
};

/** The NPC editor over the PNJ Page, hidden with it so the draft stays. */
export function NpcEditorSlot({ target, ...p }: NpcEditorSlotProps) {
  if (target === null) return null;
  const key = npcTargetKey(target);
  return (
    <div
      className="contents"
      inert={!p.active}
      style={{ visibility: p.active ? "visible" : "hidden" }}
    >
      {target.kind === "edit" ? (
        <NpcEditor key={key} {...p} id={target.id} />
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

export type NpcEditorProps = NpcEditorFrameProps & {
  /** The NPC edited, `<world>/<stem>`; give each one its own `key`. */
  id: string;
};

/** The editor of an existing NPC. */
export function NpcEditor(p: NpcEditorProps) {
  const { tx } = useCatalog();
  const [world = "", stem = ""] = p.id.split("/");
  const access = useMemo(() => npcAccess({ world, stem }), [world, stem]);
  const toast = useSavedToast();
  const onSaved = (saved: EntryBody<Npc>) => {
    toast(saved);
    p.onSaved(p.id);
  };
  // No Delete button yet: the editor only closes on a delete.
  const editor = useEntryEditor(access, onSaved, p.onClose, p.fetchFn);
  return <NpcPanel {...p} {...editor} stem={stem} title={tx.npcEditor.title} />;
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
  // The World saved in: the draft may have moved off the one opened on.
  const [world, setWorld] = useState(p.initial.world);
  const editor = useNewEntry(
    access,
    (saved, response) => {
      toast(saved);
      p.onSaved(`${world}/${createdStem(response)}`);
    },
    p.fetchFn,
  );
  const change = (part: Partial<NpcDraft>) => {
    if (part.world !== undefined) setWorld(part.world);
    editor.change(part);
  };
  return (
    <NpcPanel
      {...p}
      {...editor}
      change={change}
      stem={null}
      title={tx.npcEditor.titleNew}
    />
  );
}

type NpcPanelProps = NpcEditorFrameProps & {
  title: string;
  stem: string | null;
  state: EditorState<unknown, NpcDraft>;
  change: (part: Partial<NpcDraft>) => void;
  save: () => Promise<void>;
  dirty: boolean;
  conflict: Conflict | null;
};

/** The side panel of one NPC's draft. */
function NpcPanel(p: NpcPanelProps) {
  return (
    <EntryPanel
      {...p}
      wide
      deletion={null}
      french={(d) => d.nameFr}
      ready={() => true}
    >
      {(form) => (
        <>
          <NpcFields
            {...form}
            change={p.change}
            worlds={p.worlds}
            stem={p.stem}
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
