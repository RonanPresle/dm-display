import { useEffect } from "react";
import { keyTargetOf, shortcutFor, type ShellAction } from "../utils/shortcuts";

/**
 * The shell's one keydown listener: hidden Pages never see shortcuts.
 * `onAction` says whether it acted; only then is the key's default prevented.
 */
export function useShellShortcuts(
  onAction: (action: ShellAction) => boolean,
) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const action = shortcutFor({
        key: e.key,
        ctrlKey: e.ctrlKey,
        metaKey: e.metaKey,
        altKey: e.altKey,
        target: keyTargetOf(e.target),
      });
      if (action && onAction(action)) e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onAction]);
}
