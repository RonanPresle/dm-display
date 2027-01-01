import { useCallback } from "react";
import {
  illustrationTargetKey,
  type IllustrationEditorTarget,
} from "../utils/illustrationEditorTarget";
import type { IllustrationCategory } from "../utils/illustrationScope";
import { ALL_WORLDS } from "../utils/pages";
import { useEditorTarget } from "./useEditorTarget";

/**
 * The Illustration editor the shell has open. A new one starts in the selected
 * World, in Common under all Worlds; `refresh` reloads what a save makes stale.
 */
export function useIllustrationEditor(
  activeWorld: string,
  refresh: () => Promise<void>,
) {
  const { target, ref, open, close } =
    useEditorTarget<IllustrationEditorTarget>(illustrationTargetKey);
  const edit = useCallback(
    (id: string, world: string | null) => open({ kind: "edit", id, world }),
    [open],
  );
  const create = useCallback(
    (category: IllustrationCategory) =>
      open({
        kind: "create",
        world: activeWorld === ALL_WORLDS ? null : activeWorld,
        category,
      }),
    [open, activeWorld],
  );
  const saved = () => {
    close();
    void refresh();
  };
  return {
    edit,
    create,
    /** What the editor's slot takes. */
    slot: {
      ref,
      target,
      onClose: close,
      onStale: () => void refresh(),
      onSaved: saved,
    },
  };
}
