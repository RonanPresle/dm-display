import { useCallback, useEffect, useRef, useState } from "react";
import {
  parseApiBody,
  readApiError,
  type LoadOutcome,
  type Schema,
} from "../utils/apiResponse";

export type ApiResource<T> = {
  data: T;
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<LoadOutcome>;
};

/**
 * Loads one `/api/*` endpoint on mount and on `refresh`, validating the body
 * with `schema`. A newer load aborts the older one, whose result is ignored.
 * `what` names the resource in error messages; `empty` stands in until the
 * first load succeeds.
 */
export function useApiResource<T>(
  url: string,
  schema: Schema<T>,
  what: string,
  empty: T,
): ApiResource<T> {
  const [data, setData] = useState(empty);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const acRef = useRef<AbortController | null>(null);

  const runLoad = useCallback(async (): Promise<LoadOutcome> => {
    acRef.current?.abort();
    const ac = new AbortController();
    acRef.current = ac;
    const stale = () => acRef.current !== ac || ac.signal.aborted;
    const fail = (msg: string): LoadOutcome => {
      if (stale()) return "superseded";
      setError(msg);
      return "failed";
    };
    try {
      const res = await fetch(url, { cache: "no-store", signal: ac.signal });
      if (stale()) return "superseded";
      if (!res.ok) return fail(await readApiError(res, what));
      const body = await parseApiBody(res, schema, what);
      if (stale()) return "superseded";
      if (!body.ok) return fail(body.error);
      setData(body.data);
      setError(null);
      return "ok";
    } catch (err) {
      return fail(
        err instanceof Error ? err.message : `Failed to load ${what}`,
      );
    } finally {
      if (!stale()) setIsLoading(false);
    }
  }, [url, schema, what]);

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

  return { data, isLoading, error, refresh };
}
