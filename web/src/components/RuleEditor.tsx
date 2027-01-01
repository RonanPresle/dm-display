import { totalLinks } from "@dm-display/shared";
import { useMemo, useState } from "react";
import type { RuleKind } from "../api/client";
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
import { EntryPanel, type EditorFrame } from "./EntryPanel";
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
type RuleEditorFrameProps = Omit<EditorFrame, "active"> & {
  kind: RuleKind;
  ruleLookup: RuleLookup;
  /** The Rule is saved: what lists it is stale, and the editor done. */
  onSaved: (kind: RuleKind, id: string) => void;
  fetchFn?: Fetch;
};

const useRuleToasts = () =>
  useEntryToasts(useCatalog().tx.ruleEditor, (rule: Rule) => rule.name);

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
  const { tx } = useCatalog();
  const toasts = useRuleToasts();
  const access = useMemo(() => ruleAccess(p.kind, p.id), [p.kind, p.id]);
  const editor = useEntryEditor(
    access,
    {
      onSaved: (saved) => {
        toasts.saved(saved);
        p.onSaved(p.kind, saved.entry.id);
      },
      onStale: p.onStale,
      onDeleted: (rule) => {
        toasts.deleted(rule);
        p.onDeleted(p.kind, rule.id);
      },
    },
    p.fetchFn,
  );
  const askDelete = useUsageQuestion(
    { type: p.kind, id: p.id },
    p.usage,
    ({ uses, links }) =>
      tx.ruleEditor.confirmDelete(
        uses.npcs + uses.weapons + uses.combatants,
        totalLinks(links),
      ),
    p.fetchFn,
  );
  return (
    <RulePanel
      {...p}
      editor={editor}
      askDelete={askDelete}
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
  const toasts = useRuleToasts();
  const editor = useNewEntry(
    access,
    {
      onSaved: (saved) => {
        toasts.saved(saved);
        p.onSaved(p.kind, saved.entry.id);
      },
      onStale: p.onStale,
    },
    p.fetchFn,
  );
  return (
    <RulePanel
      {...p}
      editor={editor}
      id={null}
      askDelete={null}
      title={tx.ruleEditor.titleNew[p.kind]}
    />
  );
}

type RulePanelProps<E> = RuleEditorFrameProps & {
  title: string;
  /** The Rule edited; null for a new one. */
  id: string | null;
  editor: EntryEditor<E, RuleDraft>;
  askDelete: Deletion["ask"] | null;
};

/** The side panel of one Custom Rule's draft, with its live preview. */
function RulePanel<E>(p: RulePanelProps<E>) {
  return (
    <EntryPanel
      {...p}
      active
      french={(d) => d.nameFr}
      valid={() => true}
      ready={() => true}
      deleteBlocked={false}
      wide={false}
    >
      {(form) => (
        <>
          <RuleFields
            {...form}
            kind={p.kind}
            id={p.id}
            ruleLookup={p.ruleLookup}
          />
          <RulePreview
            kind={p.kind}
            draft={form.draft}
            ruleLookup={p.ruleLookup}
          />
        </>
      )}
    </EntryPanel>
  );
}
