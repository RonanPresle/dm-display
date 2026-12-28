import type { ValidationWarning } from "@dm-display/shared";
import { useCallback, useEffect, useReducer, useState } from "react";
import { NETWORK_ERRORS, type LoadError } from "../i18n/catalog";
import {
  readReply,
  readWriteReply,
  type ApiReply,
  type Fetch,
  type Schema,
} from "../utils/apiResponse";
import {
  editorReducer,
  isDirty,
  staleEtag,
  type EditorAction,
  type EditorState,
} from "../utils/editorState";

/** A single entry as the API answers it, read or saved. */
export type EntryBody<E> = { entry: E; warnings: ValidationWarning[] };

/** How one kind of entry is read and written; keep its identity stable. */
export type EntryAccess<E, D> = {
  /** The single-entry GET, which gives the ETag. */
  load: (fetchFn: Fetch, signal: AbortSignal) => Promise<ApiReply>;
  /** The PUT of `draft` over `entry`, if it still has `etag`. */
  replace: (
    draft: D,
    entry: E,
    etag: string,
    fetchFn: Fetch,
  ) => Promise<ApiReply>;
  schema: Schema<EntryBody<E>>;
  toDraft: (entry: E) => D;
};

/** A write refused because the entry changed, and the ways out. */
export type Conflict = {
  /** What was refused: the prompt words itself on it. */
  write: "save" | "delete";
  /** Keeps the draft; the next write asks again. */
  dismiss: () => void;
  /** Opens the entry again, dropping the draft. */
  reload: () => void;
  /** Writes the draft over the entry's current version. */
  overwrite: () => void;
};

const unreachable: LoadError = {
  code: NETWORK_ERRORS.unreachable,
  params: {},
};

/**
 * The save path every editor shares: opens the entry with its ETag, holds the
 * draft, and saves it over that version. `onSaved` gets the entry as saved; a
 * refused save keeps the draft, and a stale one comes as a `conflict`.
 */
export function useEntryEditor<E, D>(
  access: EntryAccess<E, D>,
  onSaved: (saved: EntryBody<E>) => void,
  fetchFn: Fetch = globalThis.fetch,
) {
  const [state, dispatch] = useReducer(
    (s: EditorState<E, D>, a: EditorAction<E, D>) => editorReducer(s, a),
    { kind: "loading" },
  );

  const [reloads, setReloads] = useState(0);

  useEffect(() => {
    const ac = new AbortController();
    const open = async () => {
      const reply = await access.load(fetchFn, ac.signal);
      if (ac.signal.aborted) return;
      const body = readReply(reply, access.schema);
      if (!body.ok) return dispatch({ type: "openFailed", error: body.error });
      const etag = reply.response.headers.get("ETag");
      // Only an Official entry has none, and it offers no editor.
      if (etag === null)
        return dispatch({
          type: "openFailed",
          error: { code: "officialReadOnly", params: {} },
        });
      const { entry } = body.data;
      dispatch({ type: "opened", entry, draft: access.toDraft(entry), etag });
    };
    void open().catch(() => {
      if (!ac.signal.aborted)
        dispatch({ type: "openFailed", error: unreachable });
    });
    return () => ac.abort();
  }, [access, fetchFn, reloads]);

  const change = useCallback(
    (part: Partial<D>) => dispatch({ type: "changed", change: part }),
    [],
  );

  const send = async (draft: D, entry: E, etag: string) => {
    try {
      const reply = await access.replace(draft, entry, etag, fetchFn);
      const written = readWriteReply(reply, access.schema);
      if (written.ok) return onSaved(written.data);
      dispatch({ type: "refused", refusal: written.refusal });
    } catch {
      // fetch rejects only when the server cannot be reached.
      const refusal = { error: unreachable, issues: [], etag: null };
      dispatch({ type: "refused", refusal });
    }
  };

  const save = async () => {
    if (state.kind !== "editing" || state.saving) return;
    dispatch({ type: "saving" });
    await send(state.draft, state.entry, state.etag);
  };

  const conflict = (): Conflict | null => {
    if (state.kind !== "editing") return null;
    const current = staleEtag(state.refusal);
    if (current === null) return null;
    const { draft, entry } = state;
    return {
      write: "save",
      dismiss: () => dispatch({ type: "dismissed" }),
      reload: () => {
        dispatch({ type: "reloading" });
        setReloads((n) => n + 1);
      },
      overwrite: () => {
        dispatch({ type: "overwriting" });
        void send(draft, entry, current);
      },
    };
  };

  return { state, change, save, dirty: isDirty(state), conflict: conflict() };
}
