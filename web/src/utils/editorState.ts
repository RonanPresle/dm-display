/** The shared save path of the editors, as state transitions. */
import type { ValidationWarning } from "@dm-display/shared";
import { translateError, type Catalog, type LoadError } from "../i18n/catalog";
import type { Refusal } from "./apiResponse";

export type EditorState<E, D> =
  | { kind: "loading" }
  | { kind: "loadFailed"; error: LoadError }
  | {
      kind: "editing";
      /** The entry as opened, for what the draft does not hold. */
      entry: E;
      draft: D;
      /** The entry's ETag as opened, sent as `If-Match`. */
      etag: string;
      saving: boolean;
      /** Why the last save was refused. */
      refusal: Refusal | null;
    };

export type EditorAction<E, D> =
  | { type: "opened"; entry: E; draft: D; etag: string }
  | { type: "openFailed"; error: LoadError }
  | { type: "changed"; change: Partial<D> }
  | { type: "saving" }
  | { type: "refused"; refusal: Refusal };

export function editorReducer<E, D>(
  state: EditorState<E, D>,
  action: EditorAction<E, D>,
): EditorState<E, D> {
  if (action.type === "opened") {
    const { entry, draft, etag } = action;
    return {
      kind: "editing",
      entry,
      draft,
      etag,
      saving: false,
      refusal: null,
    };
  }
  if (action.type === "openFailed")
    return { kind: "loadFailed", error: action.error };
  if (state.kind !== "editing") return state;
  if (action.type === "changed")
    return { ...state, draft: { ...state.draft, ...action.change } };
  if (action.type === "saving")
    return { ...state, saving: true, refusal: null };
  return { ...state, saving: false, refusal: action.refusal };
}

/** The first segment of each issue's JSON Pointer names the field it is on. */
export const issuesOn = (refusal: Refusal | null, field: string) =>
  refusal?.issues.filter((i) => i.path.split("/")[1] === field) ?? [];

/** The Toast of a save: `saved`, then what the server warns about. */
export const savedMessage = (
  tx: Catalog,
  saved: string,
  warnings: readonly ValidationWarning[],
) =>
  [saved, ...warnings.map((w) => translateError(tx, w.code, w.params))].join(
    " · ",
  );
