import { useCallback, useRef, useState } from "react";
import type { EditorHandle } from "../utils/leavePrompt";

/**
 * Which entry an editor has open; `keyOf` tells drafts apart and must be
 * stable. An open editor decides whether it can be replaced: it may hold
 * changes, or a write still running.
 */
export function useEditorTarget<T>(keyOf: (target: T) => string) {
  const [target, setTarget] = useState<T | null>(null);
  const ref = useRef<EditorHandle>(null);
  const open = useCallback(
    (next: T) => {
      if (target !== null && keyOf(next) === keyOf(target)) return;
      const replace = () => setTarget(() => next);
      if (ref.current) ref.current.leave(replace);
      else replace();
    },
    [target, keyOf],
  );
  const close = useCallback(() => setTarget(null), []);
  return { target, ref, open, close };
}
