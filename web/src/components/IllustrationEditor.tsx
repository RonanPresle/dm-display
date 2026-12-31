import { pickText } from "@dm-display/shared";
import { useMemo, useState, type Ref } from "react";
import {
  useEntryEditor,
  useNewEntry,
  type Conflict,
  type EntryBody,
} from "../hooks/useEntryEditor";
import { useToast } from "../hooks/useToast";
import type { Deletion } from "../hooks/useDeletePrompt";
import { useUsageQuestion } from "../hooks/useUsageQuestion";
import { useCatalog } from "../i18n/useCatalog";
import type { Fetch } from "../utils/apiResponse";
import { savedMessage, type EditorState } from "../utils/editorState";
import {
  illustrationAccess,
  illustrationImageUrl,
  newIllustrationAccess,
  type IllustrationDraft,
  type IllustrationEntryWithWorld,
} from "../utils/illustrationDraft";
import {
  illustrationTargetKey,
  type IllustrationEditorTarget,
} from "../utils/illustrationEditorTarget";
import type { IllustrationCategory } from "../utils/illustrationScope";
import type { EditorHandle } from "../utils/leavePrompt";
import type { UsageSources } from "../utils/usageSources";
import { EntryPanel } from "./EntryPanel";
import { IllustrationFields } from "./IllustrationFields";

/** What both Illustration editors take. */
export type IllustrationEditorFrameProps = {
  ref: Ref<EditorHandle>;
  /** False while the Illustrations Page is hidden: the draft stays. */
  active: boolean;
  /** The Worlds an Illustration may belong to, besides Common. */
  worlds: readonly string[];
  onClose: () => void;
  /** The entry is saved or deleted: what lists it is stale. */
  onSaved: () => void;
  fetchFn?: Fetch;
};

function useIllustrationSaved(onSaved: () => void) {
  const { tx, language } = useCatalog();
  const toast = useToast();
  return ({ entry, warnings }: EntryBody<IllustrationEntryWithWorld>) => {
    const title = pickText(entry.title, language).text;
    toast(savedMessage(tx, tx.illustrationEditor.saved(title), warnings));
    onSaved();
  };
}

type PanelProps = IllustrationEditorFrameProps & {
  title: string;
  state: EditorState<IllustrationEntryWithWorld | null, IllustrationDraft>;
  change: (part: Partial<IllustrationDraft>) => void;
  save: () => Promise<void>;
  dirty: boolean;
  conflict: Conflict | null;
  /** Null for an Illustration that does not exist yet. */
  deletion: Deletion | null;
};

function IllustrationPanel(p: PanelProps) {
  const entry = p.state.kind === "editing" ? p.state.entry : null;
  return (
    <EntryPanel
      wide={false}
      {...p}
      french={(draft) => draft.titleFr}
      ready={(draft) => entry !== null || draft.picked !== null}
    >
      {(form) => (
        <IllustrationFields
          {...form}
          change={p.change}
          url={entry && illustrationImageUrl(entry)}
          saved={entry}
          worlds={p.worlds}
        />
      )}
    </EntryPanel>
  );
}

type IllustrationEditorProps = IllustrationEditorFrameProps & {
  id: string;
  /** The World that has the entry, null for Common. */
  world: string | null;
  /** Where Scenarios, which cite an Illustration, are found. */
  usage: UsageSources;
};

/** The editor of a catalogued Illustration; give each one its own `key`. */
export function IllustrationEditor(p: IllustrationEditorProps) {
  const { tx, language } = useCatalog();
  const toast = useToast();
  const access = useMemo(
    () => illustrationAccess(p.id, p.world),
    [p.id, p.world],
  );
  const onDeleted = (entry: IllustrationEntryWithWorld) => {
    const title = pickText(entry.title, language).text;
    toast(tx.illustrationEditor.deleted(title));
    p.onSaved();
  };
  const editor = useEntryEditor(
    access,
    useIllustrationSaved(p.onSaved),
    onDeleted,
    p.fetchFn,
  );
  const ask = useUsageQuestion(
    { type: "illustrations", id: p.id },
    p.usage,
    ({ links }) => tx.illustrationEditor.confirmDelete(links.scenarios),
    p.fetchFn,
  );
  const deletion = { ask, confirm: () => void editor.remove() };
  return (
    <IllustrationPanel
      {...p}
      {...editor}
      deletion={editor.state.kind === "editing" ? deletion : null}
      title={tx.illustrationEditor.title}
    />
  );
}

/** The editor that catalogues a new image. */
export function NewIllustrationEditor(
  p: IllustrationEditorFrameProps & {
    /** The World preselected, null for Common. */
    world: string | null;
    category: IllustrationCategory;
  },
) {
  const { tx } = useCatalog();
  // Taken once: the draft keeps what it was opened on.
  const [access] = useState(() => newIllustrationAccess(p.world, p.category));
  const editor = useNewEntry(
    access,
    useIllustrationSaved(p.onSaved),
    p.fetchFn,
  );
  return (
    <IllustrationPanel
      {...p}
      {...editor}
      deletion={null}
      title={tx.illustrationEditor.titleNew}
    />
  );
}

type IllustrationEditorSlotProps = Omit<
  IllustrationEditorFrameProps,
  "fetchFn"
> & {
  usage: UsageSources;
  /** None keeps the editor closed. */
  target: IllustrationEditorTarget | null;
};

/** The editor over its Page, hidden with it so the draft stays. */
export function IllustrationEditorSlot({
  target,
  usage,
  ...p
}: IllustrationEditorSlotProps) {
  if (target === null) return null;
  const key = illustrationTargetKey(target);
  return (
    <div
      className="contents"
      inert={!p.active}
      style={{ visibility: p.active ? "visible" : "hidden" }}
    >
      {target.kind === "edit" ? (
        <IllustrationEditor
          key={key}
          id={target.id}
          world={target.world}
          usage={usage}
          {...p}
        />
      ) : (
        <NewIllustrationEditor
          key={key}
          world={target.world}
          category={target.category}
          {...p}
        />
      )}
    </div>
  );
}
