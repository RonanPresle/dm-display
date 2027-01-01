import { useRef } from "react";
import type { RuleKind } from "../api/client";
import type { RulesDrawerHandle } from "../components/RulesDrawer";
import type { CombatDispatch } from "../utils/combat";
import { saveRuleChip } from "../utils/ruleChipPrefs";
import {
  ruleTargetKey,
  type RuleEditorTarget,
} from "../utils/ruleEditorTarget";
import { useEditorTarget } from "./useEditorTarget";

/**
 * The Rule editor, and what its writes change around it: the Rules drawer shows
 * the Rule just saved, and a deleted state leaves every Combatant. `refresh`
 * reloads what a write of a kind makes stale.
 */
export function useRuleEditor(
  dispatch: CombatDispatch,
  refresh: (kind: RuleKind) => Promise<void>,
) {
  const { target, ref, open, close } =
    useEditorTarget<RuleEditorTarget>(ruleTargetKey);
  const drawerRef = useRef<RulesDrawerHandle>(null);
  return {
    isOpen: target !== null,
    open,
    drawerRef,
    /** What the editor's slot takes. */
    slot: {
      ref,
      target,
      onClose: close,
      onStale: () => {
        if (target) void refresh(target.kind);
      },
      onSaved: (kind: RuleKind, id: string) => {
        close();
        drawerRef.current?.showSaved({ type: kind, id });
        // The chip the drawer opens on next time.
        saveRuleChip(kind);
        void refresh(kind);
      },
      onDeleted: (kind: RuleKind, id: string) => {
        close();
        if (kind === "states")
          dispatch({ type: "removeConditionEverywhere", condition: id });
        void refresh(kind);
      },
    },
  };
}
