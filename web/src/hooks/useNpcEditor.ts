import type { NpcRecord } from "@dm-display/shared";
import { useCallback, useState } from "react";
import type { CombatDispatch } from "../utils/combat";
import { copyNpcDraft, newNpcDraft } from "../utils/npcDraft";
import { npcTargetKey, type NpcEditorTarget } from "../utils/npcEditorTarget";
import { ALL_WORLDS } from "../utils/pages";
import { useEditorTarget } from "./useEditorTarget";

/**
 * The NPC selected on the PNJ Page and the NPC editor, whose writes change that
 * selection and the fight. A new NPC or a duplicate starts in the selected
 * World; under all Worlds, in the source's or else the first one. `refresh`
 * reloads what a write makes stale.
 */
export function useNpcEditor(
  activeWorld: string,
  worlds: readonly string[],
  dispatch: CombatDispatch,
  refresh: () => Promise<void>,
) {
  // Kept while the Page stays mounted; filters never clear it (ADR 0001).
  const [selectedId, select] = useState<string | null>(null);
  const { target, ref, open, close } =
    useEditorTarget<NpcEditorTarget>(npcTargetKey);
  const selected = activeWorld === ALL_WORLDS ? null : activeWorld;
  const first = worlds[0] ?? "";
  const edit = useCallback(
    (npc: NpcRecord) => open({ kind: "edit", id: npc.id }),
    [open],
  );
  const create = useCallback(
    () =>
      open({
        kind: "create",
        sourceId: null,
        initial: newNpcDraft(selected ?? first),
      }),
    [open, selected, first],
  );
  const duplicate = useCallback(
    (npc: NpcRecord) =>
      open({
        kind: "create",
        sourceId: npc.id,
        initial: copyNpcDraft(npc, selected ?? npc.world),
      }),
    [open, selected],
  );
  const onSaved = (id: string) => {
    close();
    select(id);
    void refresh();
  };
  return {
    selectedId,
    select,
    edit,
    create,
    duplicate,
    /** What the editor's slot takes. */
    slot: {
      ref,
      target,
      onClose: close,
      onStale: () => void refresh(),
      onSaved,
      // Before the refresh, so that no Combatant points to an NPC off the list.
      onMoved: (from: string, to: string) => {
        dispatch({ type: "moveNpc", from, to });
        onSaved(to);
      },
      onDeleted: (id: string) => {
        close();
        select((selected) => (selected === id ? null : selected));
        dispatch({ type: "removeNpc", npcId: id });
        void refresh();
      },
    },
  };
}
