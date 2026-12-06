import {
  apiMusicResponseSchema,
  type ApiMusicResponse,
} from "@dm-display/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import { parseApiBody, readApiError } from "../utils/apiResponse";

export type MusicState = ApiMusicResponse & {
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
};

const EMPTY: ApiMusicResponse = { tracks: [], warnings: [] };

export function useMusic(): MusicState {
  const [data, setData] = useState(EMPTY);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const acRef = useRef<AbortController | null>(null);
  const runLoad = useCallback(async () => {
    acRef.current?.abort();
    const ac = (acRef.current = new AbortController());
    const stale = () => acRef.current !== ac || ac.signal.aborted;
    try {
      const init = { cache: "no-store" as const, signal: ac.signal };
      const res = await fetch("/api/music", init);
      if (stale()) return;
      if (!res.ok) {
        const msg = await readApiError(res, "music");
        if (!stale()) setError(msg);
        return;
      }
      const body = await parseApiBody(res, apiMusicResponseSchema, "music");
      if (stale()) return;
      if (!body.ok) return setError(body.error);
      setData(body.data);
      setError(null);
    } catch (err) {
      if (!stale())
        setError(err instanceof Error ? err.message : "Failed to load music");
    } finally {
      if (!stale()) setIsLoading(false);
    }
  }, []);
  const refresh = useCallback(async () => {
    setIsLoading(true);
    await runLoad();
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
