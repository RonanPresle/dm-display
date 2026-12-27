import { useCallback, useEffect, useRef, useState } from "react";
import { getView, type ViewPath } from "../api/client";
import {
  type Fetch,
  readReply,
  type LoadOutcome,
  type Schema,
} from "../utils/apiResponse";
import { NETWORK_ERRORS, type LoadError } from "../i18n/catalog";

/** Where a load stands, beside the data it last produced. */
export type LoadState = {
  isLoading: boolean;
  /** A code, translated when shown so it follows the Language. */
  error: LoadError | null;
  refresh: () => Promise<LoadOutcome>;
};
export type ApiResource<T> = T & LoadState;

/**
 * Loads one read view of the API on mount and on `refresh`, validating the body
 * with `schema`. A newer load aborts the older one, whose result is ignored.
 * `empty` stands in until the first load succeeds. An error is a code that
 * the views translate when shown (`loadErrorText`). `fetchFn` is injected
 * for tests and defaults to the browser's `fetch`.
 */
export function useApiResource<T extends object>(
  path: ViewPath,
  schema: Schema<T>,
  empty: T,
  fetchFn: Fetch = globalThis.fetch,
): ApiResource<T> {
  const [data, setData] = useState(empty);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<LoadError | null>(null);
  const acRef = useRef<AbortController | null>(null);

  const runLoad = useCallback(async (): Promise<LoadOutcome> => {
    acRef.current?.abort();
    const ac = new AbortController();
    acRef.current = ac;
    const stale = () => acRef.current !== ac || ac.signal.aborted;
    const fail = (err: LoadError): LoadOutcome => {
      if (stale()) return "superseded";
      setError(err);
      return "failed";
    };
    try {
      const reply = await getView(path, fetchFn, ac.signal);
      const body = readReply(reply, schema);
      if (stale()) return "superseded";
      if (!body.ok) return fail(body.error);
      setData(body.data);
      setError(null);
      return "ok";
    } catch {
      // fetch rejects only when the server cannot be reached (or on abort).
      return fail({ code: NETWORK_ERRORS.unreachable, params: {} });
    } finally {
      if (!stale()) setIsLoading(false);
    }
  }, [path, schema, fetchFn]);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    return runLoad();
  }, [runLoad]);

  useEffect(() => {
    // Wrapped so the linter sees async work, not a synchronous setState.
    void (async () => runLoad())();
    return () => {
      acRef.current?.abort();
      acRef.current = null;
    };
  }, [runLoad]);

  return { ...data, isLoading, error, refresh };
}
