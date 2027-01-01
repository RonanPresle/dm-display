import { useMemo, useState } from "react";
import type { Deletion } from "../hooks/useDeletePrompt";
import {
  useEntryEditor,
  useNewEntry,
  type EntryBody,
  type EntryEditor,
} from "../hooks/useEntryEditor";
import { useEntryToasts } from "../hooks/useEntryToasts";
import { useUsageQuestion } from "../hooks/useUsageQuestion";
import { useCatalog } from "../i18n/useCatalog";
import type { Fetch } from "../utils/apiResponse";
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
import type { UsageSources } from "../utils/usageSources";
import { EntryPanel, type EditorFrame } from "./EntryPanel";
import { IllustrationFields } from "./IllustrationFields";
import { PageEditor } from "./PageEditor";

/** What both Illustration editors take. */
export type IllustrationEditorFrameProps = EditorFrame & {
  /** The Worlds an Illustration may belong to, besides Common. */
  worlds: readonly string[];
  /** The entry is saved or deleted: what lists it is stale. */
  onSaved: () => void;
  fetchFn?: Fetch;
};

/** The Toasts of an Illustration, and what follows a save. */
function useIllustrationEvents({
  onSaved,
  onStale,
}: IllustrationEditorFrameProps) {
  const toasts = useEntryToasts(
    useCatalog().tx.illustrationEditor,
    (entry: IllustrationEntryWithWorld) => entry.title,
  );
  return {
    onSaved: (saved: EntryBody<IllustrationEntryWithWorld>) => {
      toasts.saved(saved);
      onSaved();
    },
    onStale,
    onDeleted: (entry: IllustrationEntryWithWorld) => {
      toasts.deleted(entry);
      onSaved();
    },
  };
}

type PanelProps = IllustrationEditorFrameProps & {
  title: string;
  editor: EntryEditor<IllustrationEntryWithWorld | null, IllustrationDraft>;
  askDelete: Deletion["ask"] | null;
};

function IllustrationPanel(p: PanelProps) {
  const { state } = p.editor;
  const entry = state.kind === "editing" ? state.entry : null;
  return (
    <EntryPanel
      {...p}
      french={(draft) => draft.titleFr}
      valid={() => true}
      deleteBlocked={false}
      wide={false}
      ready={(draft) => entry !== null || draft.picked !== null}
    >
      {(form) => (
        <IllustrationFields
          {...form}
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
  const { tx } = useCatalog();
  const access = useMemo(
    () => illustrationAccess(p.id, p.world),
    [p.id, p.world],
  );
  const editor = useEntryEditor(access, useIllustrationEvents(p), p.fetchFn);
  const askDelete = useUsageQuestion(
    { type: "illustrations", id: p.id },
    p.usage,
    ({ links }) => tx.illustrationEditor.confirmDelete(links.scenarios),
    p.fetchFn,
  );
  return (
    <IllustrationPanel
      {...p}
      editor={editor}
      askDelete={askDelete}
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
  const editor = useNewEntry(access, useIllustrationEvents(p), p.fetchFn);
  return (
    <IllustrationPanel
      {...p}
      editor={editor}
      askDelete={null}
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

/** The editor over its Page. */
export function IllustrationEditorSlot({
  target,
  usage,
  ...p
}: IllustrationEditorSlotProps) {
  if (target === null) return null;
  const key = illustrationTargetKey(target);
  return (
    <PageEditor active={p.active}>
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
    </PageEditor>
  );
}
