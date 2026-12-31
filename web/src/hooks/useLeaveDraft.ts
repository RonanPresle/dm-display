import { useReducer } from "react";
import { askingReducer, leaveStep } from "../utils/leavePrompt";
import type { Conflict } from "./useEntryEditor";
import { useUnsavedChanges } from "./useUnsavedChanges";

type LeaveDraft = {
  onClose: () => void;
  /** A write runs: the editor stays until it answers. */
  saving: boolean;
  /** Unsaved changes: leaving asks first, and the World stays. */
  dirty: boolean;
  /** Set when the write was stale. */
  conflict: Conflict | null;
  /** Told when a request to leave is taken up, asked about or not. */
  onLeaving: () => void;
};

/**
 * What every editor does with its draft: holds the World while it has unsaved
 * changes, and asks before closing drops them. `asking` is set while it asks.
 */
export function useLeaveDraft(p: LeaveDraft) {
  useUnsavedChanges(p.dirty);
  const [asking, dispatch] = useReducer(askingReducer, null);
  // One prompt at a time: a save refused as stale while asking takes over.
  if (asking && p.conflict) dispatch({ type: "stale" });
  const request = (leave: () => void) => {
    const step = leaveStep(p);
    if (step !== "stay") p.onLeaving();
    if (step === "leave") leave();
    if (step !== "ask") return;
    p.conflict?.dismiss();
    dispatch({ type: "asked", leave });
  };
  const close = () => request(p.onClose);
  const keep = () => dispatch({ type: "kept" });
  return { asking, request, close, keep };
}
