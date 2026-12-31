import type { NpcRecord } from "@dm-display/shared";
import { useCallback } from "react";
import { copyNpcDraft, newNpcDraft } from "../utils/npcDraft";
import { npcTargetKey, type NpcEditorTarget } from "../utils/npcEditorTarget";
import { ALL_WORLDS } from "../utils/pages";
import { useEditorTarget } from "./useEditorTarget";

/**
 * The NPC editor the shell has open. A new NPC or a duplicate starts in the
 * selected World; under all Worlds, in the source's or else the first one.
 */
export function useNpcEditor(activeWorld: string, worlds: readonly string[]) {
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
  return { target, ref, close, edit, create, duplicate };
}
