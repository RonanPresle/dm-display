/** Leaving a draft, and the question it raises, as state transitions. */

/** How the shell asks an open editor to make way for `then`. */
export type EditorHandle = { leave: (then: () => void) => void };

/** The question in progress: `leave` is what Discard then does. */
export type Asking = { leave: () => void } | null;

export type AskingAction =
  | { type: "asked"; leave: () => void }
  | { type: "kept" }
  /** A write refused as stale asks its own question instead. */
  | { type: "stale" };

export const askingReducer = (_: Asking, action: AskingAction): Asking =>
  action.type === "asked" ? { leave: action.leave } : null;

/**
 * What a request to leave the draft does: nothing while a write runs, since
 * its answer belongs to this editor, and a question when changes would be lost.
 */
export function leaveStep(draft: { dirty: boolean; saving: boolean }) {
  if (draft.saving) return "stay";
  return draft.dirty ? "ask" : "leave";
}
