import { pickText, totalLinks } from "@dm-display/shared";
import { useMemo, useState, type Ref } from "react";
import type { RuleKind } from "../api/client";
import type { Deletion } from "../hooks/useDeletePrompt";
import {
  useEntryEditor,
  useNewEntry,
  type Conflict,
  type EntryBody,
} from "../hooks/useEntryEditor";
import { useToast } from "../hooks/useToast";
import { useUsageQuestion } from "../hooks/useUsageQuestion";
import { loadErrorText } from "../i18n/catalog";
import { useCatalog } from "../i18n/useCatalog";
import type { Fetch } from "../utils/apiResponse";
import {
  formError,
  savedMessage,
  type EditorState,
} from "../utils/editorState";
import type { EditorHandle } from "../utils/leavePrompt";
import {
  newRuleAccess,
  ruleAccess,
  type Rule,
  type RuleDraft,
} from "../utils/ruleDraft";
import {
  ruleTargetKey,
  type RuleEditorTarget,
} from "../utils/ruleEditorTarget";
import type { RuleLookup } from "../utils/ruleLookup";
import type { UsageSources } from "../utils/usageSources";
import { EditorPanel, FieldError } from "./EditorPanel";
import { ResourceError } from "./ResourceError";
import { RuleFields, RulePreview } from "./RuleFields";

type RuleEditorSlotProps = Omit<RuleEditorFrameProps, "kind"> &
  RuleDeleteProps & {
    /** None keeps the editor closed. */
    target: RuleEditorTarget | null;
  };

/** The Rule editor over the Rules drawer. */
export function RuleEditorSlot({ target, ...p }: RuleEditorSlotProps) {
  if (target === null) return null;
  const key = ruleTargetKey(target);
  return target.mode === "edit" ? (
    <RuleEditor key={key} {...p} kind={target.kind} id={target.id} />
  ) : (
    <NewRuleEditor
      key={key}
      {...p}
      kind={target.kind}
      sourceId={target.sourceId}
    />
  );
}

/** What every Rule editor takes, to edit or to create. */
type RuleEditorFrameProps = {
  ref: Ref<EditorHandle>;
  kind: RuleKind;
  ruleLookup: RuleLookup;
  onClose: () => void;
  /** The Rule is saved: what lists it is stale, and the editor done. */
  onSaved: (kind: RuleKind, id: string) => void;
  fetchFn?: Fetch;
};

/** The Toast of a saved Rule, then the editor is done. */
function useRuleSaved({ kind, onSaved }: RuleEditorFrameProps) {
  const { tx, language } = useCatalog();
  const toast = useToast();
  return ({ entry, warnings }: EntryBody<Rule>) => {
    const name = pickText(entry.name, language).text;
    toast(savedMessage(tx, tx.ruleEditor.saved(name), warnings));
    onSaved(kind, entry.id);
  };
}

/** What only an existing Rule takes: it can be deleted. */
type RuleDeleteProps = {
  /** What may use or cite the Rule, but the Scenarios. */
  usage: UsageSources;
  /** The Rule is gone: what lists or holds it is stale, and the editor done. */
  onDeleted: (kind: RuleKind, id: string) => void;
};

export type RuleEditorProps = RuleEditorFrameProps &
  RuleDeleteProps & {
    /** The Custom Rule edited; give each one its own `key`. */
    id: string;
  };

/** The editor of an existing Custom state, quality or Skill. */
export function RuleEditor(p: RuleEditorProps) {
  const { tx, language } = useCatalog();
  const toast = useToast();
  const access = useMemo(() => ruleAccess(p.kind, p.id), [p.kind, p.id]);
  const onDeleted = (rule: Rule) => {
    toast(tx.ruleEditor.deleted(pickText(rule.name, language).text));
    p.onDeleted(p.kind, rule.id);
  };
  const editor = useEntryEditor(access, useRuleSaved(p), onDeleted, p.fetchFn);
  const ask = useUsageQuestion(
    { type: p.kind, id: p.id },
    p.usage,
    ({ uses, links }) =>
      tx.ruleEditor.confirmDelete(
        uses.npcs + uses.weapons + uses.combatants,
        totalLinks(links),
      ),
    p.fetchFn,
  );
  const deletion = { ask, confirm: () => void editor.remove() };
  return (
    <RulePanel
      {...p}
      {...editor}
      deletion={editor.state.kind === "editing" ? deletion : null}
      title={tx.ruleEditor.title[p.kind]}
    />
  );
}

export type NewRuleEditorProps = RuleEditorFrameProps & {
  /** The Rule duplicated, null for a blank one; give each its own `key`. */
  sourceId: string | null;
};

/** The editor that creates a Custom Rule, blank or from a duplicate. */
export function NewRuleEditor(p: NewRuleEditorProps) {
  const { tx } = useCatalog();
  // The draft is taken once: a refresh of the source leaves it alone.
  const [access] = useState(() => {
    const id = p.sourceId;
    const source =
      id === null
        ? undefined
        : p.kind === "skills"
          ? p.ruleLookup.getSkill(id)
          : p.ruleLookup.get(p.kind, id)?.entry;
    return newRuleAccess(p.kind, source ?? null);
  });
  const editor = useNewEntry(access, useRuleSaved(p), p.fetchFn);
  return (
    <RulePanel
      {...p}
      {...editor}
      id={null}
      deletion={null}
      title={tx.ruleEditor.titleNew[p.kind]}
    />
  );
}

type RulePanelProps = RuleEditorFrameProps & {
  title: string;
  /** The Rule edited; null for a new one. */
  id: string | null;
  state: EditorState<unknown, RuleDraft>;
  change: (part: Partial<RuleDraft>) => void;
  save: () => Promise<void>;
  dirty: boolean;
  conflict: Conflict | null;
  deletion: Deletion | null;
};

/** The side panel of one Custom Rule's draft, with its live preview. */
function RulePanel(p: RulePanelProps) {
  const { tx } = useCatalog();
  const { state } = p;
  const [tried, setTried] = useState(false);
  const editing = state.kind === "editing" ? state : null;
  const nameMissing = tried && editing?.draft.nameFr.trim() === "";
  const onSave = () => {
    setTried(true);
    if (editing?.draft.nameFr.trim()) void p.save();
  };
  const error = formError(tx, editing?.refusal ?? null);

  return (
    <EditorPanel
      ref={p.ref}
      title={p.title}
      active
      onClose={p.onClose}
      onSave={onSave}
      canSave={editing !== null && !editing.saving}
      saving={editing?.saving ?? false}
      dirty={p.dirty}
      error={error && <FieldError message={error} />}
      conflict={p.conflict}
      deletion={p.deletion}
    >
      {state.kind === "loading" && <output>{tx.dataDir.loading}</output>}
      {state.kind === "loadFailed" && (
        <ResourceError message={loadErrorText(tx, state.error)} />
      )}
      {editing && (
        <>
          <RuleFields
            kind={p.kind}
            id={p.id}
            draft={editing.draft}
            change={p.change}
            refusal={editing.refusal}
            nameMissing={nameMissing}
            ruleLookup={p.ruleLookup}
          />
          <RulePreview
            kind={p.kind}
            draft={editing.draft}
            ruleLookup={p.ruleLookup}
          />
        </>
      )}
    </EditorPanel>
  );
}
