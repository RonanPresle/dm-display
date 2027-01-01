import type { ApiScenarioResponse } from "@dm-display/shared";
import { useMemo, useState } from "react";
import { useCatalog } from "../i18n/useCatalog";
import type { Fetch } from "../utils/apiResponse";
import { savedMessage } from "../utils/editorState";
import { scenarioAccess } from "../utils/scenarioDraft";
import { useEntryEditor } from "./useEntryEditor";
import { useToast } from "./useToast";

/**
 * Whether the Scenario of `world` is being edited, and the draft if so. The
 * editor closes with its World: the shell only lets one without changes go.
 */
export function useScenarioEditor(
  world: string,
  onSaved: (world: string, data: ApiScenarioResponse) => void,
  fetchFn: Fetch | undefined,
) {
  const { tx } = useCatalog();
  const toast = useToast();
  const [editing, setEditing] = useState<{
    world: string;
    newText: string;
  } | null>(null);
  if (editing !== null && editing.world !== world) setEditing(null);
  const access = useMemo(
    () =>
      editing === null ? null : scenarioAccess(editing.world, editing.newText),
    [editing],
  );
  const editor = useEntryEditor(
    access,
    {
      onSaved: ({ entry, warnings }) => {
        setEditing(null);
        toast(savedMessage(tx, tx.scenario.saved(world), warnings));
        onSaved(world, { scenario: entry, warnings });
      },
      // Nothing else shows a Scenario, and the editor shows the draft.
      onStale: () => {},
      // A Scenario is never deleted.
      onDeleted: () => {},
    },
    fetchFn,
  );
  const open = editing !== null;
  return {
    open,
    editor,
    /** The text being written; null until there is one. */
    draft:
      open && editor.state.kind === "editing"
        ? editor.state.draft.markdown
        : null,
    /** `newText` is what a Scenario still to be created starts from. */
    start: (newText: string) => setEditing({ world, newText }),
    close: () => setEditing(null),
  };
}
