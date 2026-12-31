import type { NpcRecord } from "@dm-display/shared";
import {
  useEffect,
  useMemo,
  useRef,
  type KeyboardEvent,
  type RefObject,
  type UIEvent,
} from "react";
import { useLeaveDraft } from "../hooks/useLeaveDraft";
import { useOverlay } from "../hooks/useOverlay";
import type { useScenarioEditor } from "../hooks/useScenarioEditor";
import { loadErrorText } from "../i18n/catalog";
import { useCatalog } from "../i18n/useCatalog";
import { formError } from "../utils/editorState";
import type { Illustration } from "../utils/illustrationScope";
import { ruleReferences, worldReferences } from "../utils/pickerReferences";
import type { PickerReference } from "../utils/referencePicker";
import type { RuleLookup } from "../utils/ruleLookup";
import { scrollAlong } from "../utils/scenarioToc";
import { ConflictPrompt } from "./ConflictPrompt";
import { FieldError } from "./EditorPanel";
import { MarkdownField } from "./MarkdownField";
import { ResourceError } from "./ResourceError";
import { Button } from "./ui/Button";

type ScenarioEditorProps = {
  world: string;
  session: ReturnType<typeof useScenarioEditor>;
  /** False while its Page is hidden: Escape then leaves it alone. */
  active: boolean;
  ruleLookup: RuleLookup;
  npcs: readonly NpcRecord[];
  illustrations: readonly Illustration[];
  /** The editor's column, which holds the textarea. */
  column: RefObject<HTMLDivElement | null>;
  /** The reading column, scrolled along with the text. */
  reading: RefObject<HTMLElement | null>;
};

const textarea = (column: RefObject<HTMLElement | null>) =>
  column.current?.querySelector("textarea");

type EditorHeaderProps = {
  world: string;
  dirty: boolean;
  saving: boolean;
  canSave: boolean;
  onSave: () => void;
  onCancel: () => void;
  /** Set while the editor asks whether to drop the changes. */
  discard: (() => void) | null;
  onKeep: () => void;
};

/** The editor's title, and Cancel and Save or the discard question. */
function EditorHeader(p: EditorHeaderProps) {
  const { tx } = useCatalog();
  const t = tx.scenario;
  const keepRef = useRef<HTMLButtonElement>(null);
  const asking = p.discard !== null;
  useEffect(() => {
    if (asking) keepRef.current?.focus();
  }, [asking]);
  return (
    <div className="flex flex-none flex-wrap items-center gap-x-2 gap-y-1.5 border-b border-divider px-3.5 py-2.5">
      <div className="flex min-w-40 flex-1 flex-col">
        <h2 className="font-heading text-lg leading-tight font-semibold">
          {t.editorTitle(p.world)}
        </h2>
        <span className="font-mono text-[11px] text-neutral-700">
          {`worlds/${p.world}/scenario.md`}
        </span>
      </div>
      {p.discard ? (
        <>
          <span className="text-[13px]">{tx.editor.discardQuestion}</span>
          <Button variant="primary" onClick={p.discard}>
            {tx.editor.discard}
          </Button>
          <Button ref={keepRef} variant="secondary" onClick={p.onKeep}>
            {tx.editor.keepEditing}
          </Button>
        </>
      ) : (
        <>
          <output className="text-[11.5px] text-accent-700">
            {p.dirty ? t.dirty : ""}
          </output>
          <Button variant="secondary" onClick={p.onCancel} disabled={p.saving}>
            {tx.editor.cancel}
          </Button>
          <Button variant="primary" onClick={p.onSave} disabled={!p.canSave}>
            {tx.editor.save}
          </Button>
        </>
      )}
    </div>
  );
}

type EditorTextProps = {
  state: ReturnType<typeof useScenarioEditor>["editor"]["state"];
  showRefusal: boolean;
  onChange: (markdown: string) => void;
  references: readonly PickerReference[];
};

/** The text field once the Scenario is open, under why a save was refused. */
function EditorText(p: EditorTextProps) {
  const { tx, language } = useCatalog();
  const { state } = p;
  if (state.kind === "loading")
    return <output className="p-3.5">{tx.scenario.loading}</output>;
  if (state.kind === "loadFailed")
    return <ResourceError message={loadErrorText(tx, state.error)} />;
  const error = p.showRefusal ? formError(tx, state.refusal) : null;
  return (
    <>
      {error && (
        <div className="px-3.5 py-2">
          <FieldError message={error} />
        </div>
      )}
      <fieldset disabled={state.saving} className="contents">
        <div className="min-h-0 flex-1">
          <MarkdownField
            label={tx.scenario.textLabel}
            value={state.draft.markdown}
            onChange={p.onChange}
            lang={language}
            references={p.references}
            profile="document"
          />
        </div>
      </fieldset>
    </>
  );
}

/** The Markdown editor of one World's Scenario, beside its reading column. */
export function ScenarioEditor({
  world,
  session,
  active,
  ruleLookup,
  npcs,
  illustrations,
  column,
  reading,
}: ScenarioEditorProps) {
  const { tx, language } = useCatalog();
  const { editor, close: onClose } = session;
  const { state, dirty, conflict } = editor;
  const editing = state.kind === "editing" ? state : null;
  const saving = editing?.saving ?? false;
  const { asking, close, keep } = useLeaveDraft({
    onClose,
    saving,
    dirty,
    conflict,
    onLeaving: () => {},
  });
  const keepEditing = () => {
    keep();
    textarea(column)?.focus();
  };
  useOverlay(active, asking ? keepEditing : (conflict?.dismiss ?? close));
  const references = useMemo(
    () => [
      ...ruleReferences(ruleLookup.sources, language),
      ...worldReferences(npcs, illustrations, world, language, tx),
    ],
    [ruleLookup, npcs, illustrations, world, language, tx],
  );
  const opened = editing !== null;
  useEffect(() => {
    if (opened) textarea(column)?.focus();
  }, [opened, column]);

  const save = () => void editor.save();
  const onKeyDown = (e: KeyboardEvent) => {
    if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "s") return;
    e.preventDefault();
    save();
  };
  const onScroll = ({ target }: UIEvent) => {
    if (target instanceof HTMLTextAreaElement && reading.current)
      scrollAlong(target, reading.current);
  };
  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- Ctrl+S from anywhere in the editor
    <div
      ref={column}
      data-editor
      tabIndex={-1}
      onKeyDown={onKeyDown}
      onScrollCapture={onScroll}
      className="flex min-h-0 min-w-0 flex-col border-r border-divider bg-bg"
    >
      <EditorHeader
        world={world}
        dirty={dirty}
        saving={saving}
        canSave={editing !== null && !saving}
        onSave={save}
        onCancel={close}
        discard={asking?.leave ?? null}
        onKeep={keepEditing}
      />
      {conflict && !asking && <ConflictPrompt conflict={conflict} />}
      <EditorText
        state={state}
        // A stale save has its own prompt.
        showRefusal={!conflict}
        onChange={(markdown) => editor.change({ markdown })}
        references={references}
      />
    </div>
  );
}
