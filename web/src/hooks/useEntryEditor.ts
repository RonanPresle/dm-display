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
  type Write,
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
  /** The DELETE of `entry`, if it still has `etag`. */
  remove: (entry: E, etag: string, fetchFn: Fetch) => Promise<ApiReply>;
  schema: Schema<EntryBody<E>>;
  toDraft: (entry: E) => D;
};

/** A write refused because the entry changed, and the ways out. */
export type Conflict = {
  /** What was refused: the prompt words itself on it. */
  write: Write;
  /** Keeps the draft; the next write asks again. */
  dismiss: () => void;
  /** Opens the entry again, dropping the draft. */
  reload: () => void;
  /** Sends the refused write again, over the entry's current version. */
  overwrite: () => void;
};

const unreachable: LoadError = {
  code: NETWORK_ERRORS.unreachable,
  params: {},
};

/** A DELETE answers 204: there is nothing to read. */
const NO_BODY: Schema<null> = {
  safeParse: () => ({ success: true, data: null }),
};

/**
 * The save path every editor shares: opens the entry with its ETag, holds the
 * draft, and saves or deletes that version. `onSaved` gets the entry as saved;
 * a refused write keeps the draft, and a stale one comes as a `conflict`.
 */
export function useEntryEditor<E, D>(
  access: EntryAccess<E, D>,
  onSaved: (saved: EntryBody<E>) => void,
  onDeleted: () => void,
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

  const attempt = async <T>(
    request: () => Promise<ApiReply>,
    schema: Schema<T>,
    done: (data: T) => void,
  ) => {
    try {
      const written = readWriteReply(await request(), schema);
      if (written.ok) return done(written.data);
      dispatch({ type: "refused", refusal: written.refusal });
    } catch {
      // fetch rejects only when the server cannot be reached.
      const refusal = { error: unreachable, issues: [], etag: null };
      dispatch({ type: "refused", refusal });
    }
  };

  const send = (write: Write, draft: D, entry: E, etag: string) =>
    write === "save"
      ? attempt(
          () => access.replace(draft, entry, etag, fetchFn),
          access.schema,
          onSaved,
        )
      : attempt(() => access.remove(entry, etag, fetchFn), NO_BODY, onDeleted);

  const start = async (write: Write) => {
    if (state.kind !== "editing" || state.saving) return;
    dispatch({ type: "writing", write });
    await send(write, state.draft, state.entry, state.etag);
  };
  const save = () => start("save");
  const remove = () => start("delete");

  const conflict = (): Conflict | null => {
    if (state.kind !== "editing") return null;
    const current = staleEtag(state.refusal);
    if (current === null) return null;
    const { write, draft, entry } = state;
    return {
      write,
      dismiss: () => dispatch({ type: "dismissed" }),
      reload: () => {
        dispatch({ type: "reloading" });
        setReloads((n) => n + 1);
      },
      overwrite: () => {
        dispatch({ type: "overwriting" });
        void send(write, draft, entry, current);
      },
    };
  };

  return {
    state,
    change,
    save,
    remove,
    dirty: isDirty(state),
    conflict: conflict(),
  };
}
