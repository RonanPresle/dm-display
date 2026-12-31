import { pickText } from "@dm-display/shared";
import { useMemo, useState, type Ref } from "react";
import { commonImageUrl, worldImageUrl } from "../api/client";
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
import {
  illustrationAccess,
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
  /** The entry is saved: what lists it is stale, and the editor done. */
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
};

const imageUrl = ({ world, file }: IllustrationEntryWithWorld) =>
  world === null ? commonImageUrl(file) : worldImageUrl(world, file);

function IllustrationPanel(p: PanelProps) {
  const entry = p.state.kind === "editing" ? p.state.entry : null;
  return (
    <EntryPanel
      {...p}
      deletion={null}
      ready={(draft) => entry !== null || draft.picked !== null}
    >
      {(form) => (
        <IllustrationFields
          {...form}
          change={p.change}
          url={entry && imageUrl(entry)}
          worlds={p.worlds}
          scopeLocked={entry !== null}
        />
      )}
    </EntryPanel>
  );
}

/** The editor of a catalogued Illustration; give each one its own `key`. */
export function IllustrationEditor(
  p: IllustrationEditorFrameProps & { id: string },
) {
  const { tx } = useCatalog();
  const access = useMemo(() => illustrationAccess(p.id), [p.id]);
  // Deleting is not offered yet.
  const editor = useEntryEditor(
    access,
    useIllustrationSaved(p.onSaved),
    p.onClose,
    p.fetchFn,
  );
  return (
    <IllustrationPanel {...p} {...editor} title={tx.illustrationEditor.title} />
  );
}

/** The editor that catalogues a new image. */
export function NewIllustrationEditor(
  p: IllustrationEditorFrameProps & {
    /** The World preselected, `""` for Common. */
    world: string;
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
      title={tx.illustrationEditor.titleNew}
    />
  );
}

type IllustrationEditorSlotProps = Omit<
  IllustrationEditorFrameProps,
  "fetchFn"
> & {
  /** None keeps the editor closed. */
  target: IllustrationEditorTarget | null;
};

/** The editor over its Page, hidden with it so the draft stays. */
export function IllustrationEditorSlot({
  target,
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
        <IllustrationEditor key={key} id={target.id} {...p} />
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
