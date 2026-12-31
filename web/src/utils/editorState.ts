/** The shared save path of the editors, as state transitions. */
import type { ValidationWarning } from "@dm-display/shared";
import {
  loadErrorText,
  translateError,
  type Catalog,
  type LoadError,
} from "../i18n/catalog";
import type { Refusal } from "./apiResponse";

export type Write = "save" | "delete";

export type EditorState<E, D> =
  | { kind: "loading" }
  | { kind: "loadFailed"; error: LoadError }
  | {
      kind: "editing";
      /** The entry as opened, for what the draft does not hold. */
      entry: E;
      draft: D;
      /** The draft as opened, which tells whether there are unsaved changes. */
      opened: D;
      /** The entry's ETag as opened, sent as `If-Match`. */
      etag: string;
      /** True while a write runs, a delete too. */
      saving: boolean;
      /** The last write sent, which a refusal is about. */
      write: Write;
      /** Why the last save was refused. */
      refusal: Refusal | null;
    };

export type EditorAction<E, D> =
  | { type: "opened"; entry: E; draft: D; etag: string }
  | { type: "openFailed"; error: LoadError }
  | { type: "changed"; change: Partial<D> }
  | { type: "writing"; write: Write }
  | { type: "refused"; refusal: Refusal }
  /** The answers to the prompt of a stale save. */
  | { type: "dismissed" }
  | { type: "overwriting" }
  | { type: "reloading" };

/** An editor just opened on `draft`: nothing written, nothing unsaved. */
export const openedState = <E, D>(
  entry: E,
  draft: D,
  etag: string,
): EditorState<E, D> => ({
  kind: "editing",
  entry,
  draft,
  opened: draft,
  etag,
  saving: false,
  write: "save",
  refusal: null,
});

export function editorReducer<E, D>(
  state: EditorState<E, D>,
  action: EditorAction<E, D>,
): EditorState<E, D> {
  if (action.type === "opened")
    return openedState(action.entry, action.draft, action.etag);
  if (action.type === "openFailed")
    return { kind: "loadFailed", error: action.error };
  if (action.type === "reloading") return { kind: "loading" };
  if (state.kind !== "editing") return state;
  if (action.type === "changed")
    return { ...state, draft: { ...state.draft, ...action.change } };
  if (action.type === "writing") {
    const { write } = action;
    return { ...state, write, saving: true, refusal: null };
  }
  if (action.type === "dismissed") return { ...state, refusal: null };
  if (action.type === "overwriting") {
    const etag = staleEtag(state.refusal) ?? state.etag;
    return { ...state, etag, saving: true, refusal: null };
  }
  return { ...state, saving: false, refusal: action.refusal };
}

/**
 * Unsaved changes: closing would lose them. Drafts are plain JSON; a picked
 * file reads as `{}`, so picking one differs from the `null` opened with.
 */
export const isDirty = <E, D>(state: EditorState<E, D>) =>
  state.kind === "editing" &&
  JSON.stringify(state.draft) !== JSON.stringify(state.opened);

/**
 * The entry's current ETag when a write was refused as stale: it changed since
 * it was opened, so the GM has to choose.
 */
export const staleEtag = (refusal: Refusal | null) =>
  refusal?.error.code === "preconditionFailed" ? refusal.etag : null;

/** The first segment of each issue's JSON Pointer names the field it is on. */
export const issuesOn = (refusal: Refusal | null, field: string) =>
  refusal?.issues.filter((i) => i.path.split("/")[1] === field) ?? [];

/** A refusal's issues: under the field that shows them, else in the footer. */
export function entryIssues(refusal: Refusal | null) {
  const name = issuesOn(refusal, "name");
  const description = issuesOn(refusal, "description");
  const shown = new Set([...name, ...description]);
  const others = refusal?.issues.filter((i) => !shown.has(i)) ?? [];
  return { name, description, others };
}

/** What no field shows of a refusal: its other issues, else its reason. */
export function formError(tx: Catalog, refusal: Refusal | null) {
  if (!refusal) return null;
  if (refusal.issues.length === 0) return loadErrorText(tx, refusal.error);
  const { others } = entryIssues(refusal);
  return others.map((i) => translateError(tx, i.code, i.params)).join(" · ");
}

/** The Toast of a save: `saved`, then what the server warns about. */
export const savedMessage = (
  tx: Catalog,
  saved: string,
  warnings: readonly ValidationWarning[],
) =>
  [saved, ...warnings.map((w) => translateError(tx, w.code, w.params))].join(
    " · ",
  );
