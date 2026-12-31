import type { Conflict } from "../hooks/useEntryEditor";
import { useCatalog } from "../i18n/useCatalog";
import { EditorPrompt } from "./EditorPrompt";

/** The question of a write refused as stale, worded on what was refused. */
export function ConflictPrompt({ conflict }: { conflict: Conflict }) {
  const { tx } = useCatalog();
  const del = conflict.write === "delete";
  return (
    <EditorPrompt
      tone="accent"
      title={tx.editor.conflict}
      description={del ? tx.editor.conflictDelete : tx.editor.conflictSave}
      safe={{ label: tx.editor.cancel, onClick: conflict.dismiss }}
      actions={[
        {
          label: tx.editor.reload,
          variant: "secondary",
          onClick: conflict.reload,
        },
        {
          label: del ? tx.editor.deleteAnyway : tx.editor.overwrite,
          variant: del ? "danger" : "primary",
          onClick: conflict.overwrite,
        },
      ]}
    />
  );
}
