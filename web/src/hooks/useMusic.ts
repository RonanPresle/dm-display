import {
  apiMusicResponseSchema,
  type ApiMusicResponse,
} from "@dm-display/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  parseApiBody,
  readApiError,
  type LoadOutcome,
} from "../utils/apiResponse";

export type MusicState = ApiMusicResponse & {
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<LoadOutcome>;
};

const EMPTY: ApiMusicResponse = { tracks: [], warnings: [] };

export function useMusic(): MusicState {
  const [data, setData] = useState(EMPTY);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const acRef = useRef<AbortController | null>(null);
  const runLoad = useCallback(async (): Promise<LoadOutcome> => {
    acRef.current?.abort();
    const ac = (acRef.current = new AbortController());
    const stale = () => acRef.current !== ac || ac.signal.aborted;
    const fail = (msg: string): LoadOutcome => {
      if (stale()) return "superseded";
      setError(msg);
      return "failed";
    };
    try {
      const init = { cache: "no-store" as const, signal: ac.signal };
      const res = await fetch("/api/music", init);
      if (stale()) return "superseded";
      if (!res.ok) return fail(await readApiError(res, "music"));
      const body = await parseApiBody(res, apiMusicResponseSchema, "music");
      if (stale()) return "superseded";
      if (!body.ok) return fail(body.error);
      setData(body.data);
      setError(null);
      return "ok";
    } catch (err) {
      return fail(err instanceof Error ? err.message : "Failed to load music");
    } finally {
      if (!stale()) setIsLoading(false);
    }
  }, []);
  const refresh = useCallback(async () => {
    setIsLoading(true);
    return runLoad();
  }, [runLoad]);
  useEffect(() => {
    void runLoad();
    return () => {
      acRef.current?.abort();
      acRef.current = null;
    };
  }, [runLoad]);
  return { ...data, isLoading, error, refresh };
}
