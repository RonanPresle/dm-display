import type { ValidationWarning } from "@dm-display/shared";
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useReducer,
  useState,
} from "react";
import { NETWORK_ERRORS, type LoadError } from "../i18n/catalog";
import {
  readReply,
  readWriteReply,
  type ApiReply,
  type Fetch,
  type Refusal,
  type Schema,
} from "../utils/apiResponse";
import {
  editorReducer,
  isDirty,
  openedState,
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
  /** The DELETE of `entry`, if it still has `etag`; null if it has none. */
  remove:
    ((entry: E, etag: string, fetchFn: Fetch) => Promise<ApiReply>) | null;
  schema: Schema<EntryBody<E>>;
  toDraft: (entry: E) => D;
  /**
   * What to write into the draft of the version just opened, unsaved; null to
   * leave it as opened.
   */
  prefill?: (etag: string) => Partial<D> | null;
};

/** How one kind of entry is created: nothing to load, no version to match. */
export type CreateAccess<E, D> = {
  /** What the editor opens on. */
  draft: D;
  /** The POST of `draft`. */
  create: (draft: D, fetchFn: Fetch) => Promise<ApiReply>;
  schema: Schema<EntryBody<E>>;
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

/** An editor's draft and its writes, as its panel takes them. */
export type EntryEditor<E, D> = {
  state: EditorState<E, D>;
  change: (part: Partial<D>) => void;
  save: () => Promise<void>;
  /** Null for an entry that does not exist yet. */
  remove: (() => Promise<void>) | null;
  /** Unsaved changes. */
  dirty: boolean;
  /** Set when the last write was stale. */
  conflict: Conflict | null;
};

/** What a write was sent with, and answered. */
export type Sent<D> = {
  /** The draft as sent: an Overwrite sends what was typed since the refusal. */
  draft: D;
  response: Response;
};

/** What the writes of an editor tell it; `onSaved` gets the entry as saved. */
export type WriteEvents<E, D> = {
  onSaved: (saved: EntryBody<E>, sent: Sent<D>) => void;
  /**
   * The lists may be stale though nothing was saved, and the editor stays: a
   * refused move may have written half, and a conflict or an entry that cannot
   * be opened means that someone else wrote.
   */
  onStale: () => void;
};

const unreachable: LoadError = {
  code: NETWORK_ERRORS.unreachable,
  params: {},
};

/** A DELETE answers 204: there is nothing to read. */
const NO_BODY: Schema<null> = {
  safeParse: () => ({ success: true, data: null }),
};

/** One write: `done` gets its answer, else `refused` says why not. */
async function attempt<T>(
  request: () => Promise<ApiReply>,
  schema: Schema<T>,
  done: (data: T, response: Response) => void,
  refused: (refusal: Refusal) => void,
) {
  try {
    const reply = await request();
    const written = readWriteReply(reply, schema);
    if (written.ok) return done(written.data, reply.response);
    refused(written.refusal);
  } catch {
    // fetch rejects only when the server cannot be reached.
    refused({ error: unreachable, issues: [], etag: null });
  }
}

/** The draft of one editor, and the guard that runs one write at a time. */
function useDraft<E, D>(initial: () => EditorState<E, D>, onStale: () => void) {
  const [state, dispatch] = useReducer(
    (s: EditorState<E, D>, a: EditorAction<E, D>) => editorReducer(s, a),
    undefined,
    initial,
  );
  const change = useCallback(
    (part: Partial<D>) => dispatch({ type: "changed", change: part }),
    [],
  );
  const refuse = (refusal: Refusal) => {
    dispatch({ type: "refused", refusal });
    onStale();
  };
  const start = async (
    write: Write,
    send: (
      editing: Extract<EditorState<E, D>, { kind: "editing" }>,
    ) => Promise<void>,
  ) => {
    if (state.kind !== "editing" || state.saving) return;
    dispatch({ type: "writing", write });
    await send(state);
  };
  return { state, dispatch, change, refuse, start, dirty: isDirty(state) };
}

/**
 * The save path every editor shares: opens the entry with its ETag, holds the
 * draft, and saves or deletes that version. A refused write keeps the draft,
 * and a stale one comes as a `conflict`.
 */
export function useEntryEditor<E, D>(
  /** Null while the editor is closed: the next one opens anew. */
  access: EntryAccess<E, D> | null,
  {
    onSaved,
    onStale,
    onDeleted,
  }: WriteEvents<E, D> & { onDeleted: (entry: E) => void },
  fetchFn: Fetch = globalThis.fetch,
): EntryEditor<E, D> & { remove: () => Promise<void> } {
  const { state, dispatch, change, refuse, start, dirty } = useDraft<E, D>(
    () => ({ kind: "loading" }),
    onStale,
  );

  const [reloads, setReloads] = useState(0);
  const openFailed = useEffectEvent((error: LoadError) => {
    dispatch({ type: "openFailed", error });
    onStale();
  });

  // A closed editor drops its draft, so that the next one opens anew.
  if (access === null && state.kind !== "loading")
    dispatch({ type: "reloading" });

  useEffect(() => {
    if (access === null) return;
    const ac = new AbortController();
    const open = async () => {
      const reply = await access.load(fetchFn, ac.signal);
      if (ac.signal.aborted) return;
      const body = readReply(reply, access.schema);
      if (!body.ok) return openFailed(body.error);
      const etag = reply.response.headers.get("ETag");
      // Only an Official entry has none, and it offers no editor.
      if (etag === null)
        return dispatch({
          type: "openFailed",
          error: { code: "officialReadOnly", params: {} },
        });
      const { entry } = body.data;
      dispatch({ type: "opened", entry, draft: access.toDraft(entry), etag });
      const unsaved = access.prefill?.(etag);
      if (unsaved) dispatch({ type: "changed", change: unsaved });
    };
    void open().catch(() => {
      if (!ac.signal.aborted)
        dispatch({ type: "openFailed", error: unreachable });
    });
    return () => ac.abort();
  }, [access, fetchFn, reloads, dispatch]);

  const send = async (write: Write, draft: D, entry: E, etag: string) => {
    if (access === null) return;
    if (write === "save")
      return attempt(
        () => access.replace(draft, entry, etag, fetchFn),
        access.schema,
        (saved, response) => onSaved(saved, { draft, response }),
        refuse,
      );
    const { remove } = access;
    if (remove === null) return;
    return attempt(
      () => remove(entry, etag, fetchFn),
      NO_BODY,
      () => onDeleted(entry),
      refuse,
    );
  };

  const write = (kind: Write) =>
    start(kind, ({ draft, entry, etag }) => send(kind, draft, entry, etag));
  const save = () => write("save");
  const remove = () => (access?.remove ? write("delete") : Promise.resolve());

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
    dirty,
    conflict: conflict(),
  };
}

/** The same save path for an entry that does not exist yet. */
export function useNewEntry<E, D>(
  access: CreateAccess<E, D>,
  { onSaved, onStale }: WriteEvents<E, D>,
  fetchFn: Fetch = globalThis.fetch,
): EntryEditor<null, D> {
  const { state, change, refuse, start, dirty } = useDraft<null, D>(
    () => openedState(null, access.draft, ""),
    onStale,
  );
  const save = () =>
    start("save", ({ draft }) =>
      attempt(
        () => access.create(draft, fetchFn),
        access.schema,
        (saved, response) => onSaved(saved, { draft, response }),
        refuse,
      ),
    );
  return { state, change, save, remove: null, dirty, conflict: null };
}
