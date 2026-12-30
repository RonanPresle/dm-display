import { countEntryUsage, pickText, type Talent } from "@dm-display/shared";
import { useMemo } from "react";
import type { Deletion } from "../hooks/useDeletePrompt";
import { useEntryEditor } from "../hooks/useEntryEditor";
import { useToast } from "../hooks/useToast";
import { loadErrorText } from "../i18n/catalog";
import { useCatalog } from "../i18n/useCatalog";
import type { Fetch } from "../utils/apiResponse";
import { talentAccess } from "../utils/talentDraft";
import { loadScenarios, type UsageSources } from "../utils/talentUsage";
import {
  TalentPanel,
  useTalentSaved,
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
  const { tx, language } = useCatalog();
  const toast = useToast();
  const access = useMemo(() => talentAccess(p.id), [p.id]);
  const onDeleted = (talent: Talent) => {
    toast(tx.talentEditor.deleted(pickText(talent.name, language).text));
    p.onDeleted();
  };
  const editor = useEntryEditor(
    access,
    useTalentSaved(p.onSaved),
    onDeleted,
    p.fetchFn,
  );
  /** A list not loaded counts as empty: why nothing can be counted, if so. */
  const notCounted = () => {
    if (p.usage.lists.some((l) => l.isLoading)) return tx.dataDir.loading;
    const error = p.usage.lists.find((l) => l.error)?.error;
    return error ? loadErrorText(tx, error) : null;
  };
  const ask: Deletion["ask"] = async (signal) => {
    const unready = notCounted();
    if (unready !== null) return { ok: false, error: unready };
    const loaded = await loadScenarios(
      p.usage.worlds,
      p.fetchFn ?? globalThis.fetch,
      signal,
    );
    if (!loaded.ok)
      return { ok: false, error: loadErrorText(tx, loaded.error) };
    const { uses, links } = countEntryUsage(
      { type: "talents", id: p.id },
      { ...p.usage.data, scenarios: loaded.scenarios },
    );
    const lost = links.talents + links.rules + links.npcs + links.scenarios;
    return {
      ok: true,
      question: tx.talentEditor.confirmDelete(uses.npcs, lost),
    };
  };
  const deletion = { ask, confirm: () => void editor.remove() };
  return (
    <TalentPanel
      {...p}
      {...editor}
      deletion={editor.state.kind === "editing" ? deletion : null}
      title={tx.talentEditor.title}
    />
  );
}
