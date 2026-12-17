import { createContext, useCallback, useState } from "react";
import type { RulesFocus } from "../utils/rulesFocus";

/**
 * Opens the Rules drawer on an entry (the go-to link of a popover); null where
 * there is no drawer to open.
 */
export const GoToRulesContext = createContext<
  ((focus: RulesFocus) => void) | null
>(null);

/**
 * The entry the drawer was opened on. `key` changes on each go-to, so the
 * drawer remounts on the new entry when it was already open; the focus is
 * forgotten when the drawer closes.
 */
export function useGoToRules(open: boolean, openDrawer: () => void) {
  const [goTo, setGoTo] = useState<{ focus: RulesFocus; key: number } | null>(
    null,
  );
  if (!open && goTo) setGoTo(null);
  const goToRules = useCallback(
    (focus: RulesFocus) => {
      setGoTo((cur) => ({ focus, key: (cur?.key ?? 0) + 1 }));
      openDrawer();
    },
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- openDrawer only sets state
    [],
  );
  return {
    drawerKey: goTo?.key ?? 0,
    drawerFocus: goTo?.focus ?? null,
    goToRules,
  };
}
