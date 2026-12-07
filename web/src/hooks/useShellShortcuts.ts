import { useEffect } from "react";
import { keyTargetOf, shortcutFor, type ShellAction } from "../utils/shortcuts";

/** The shell's one keydown listener: hidden Pages never see shortcuts. */
export function useShellShortcuts(onAction: (action: ShellAction) => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const action = shortcutFor({
        key: e.key,
        ctrlKey: e.ctrlKey,
        metaKey: e.metaKey,
        altKey: e.altKey,
        target: keyTargetOf(e.target),
      });
      if (!action) return;
      e.preventDefault();
      onAction(action);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onAction]);
}
