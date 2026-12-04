import type { ApiErrorResponse, ApiMusicResponse } from "@dm-display/shared";
import { useCallback, useEffect, useRef, useState } from "react";

export type MusicState = ApiMusicResponse & {
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
};

const EMPTY: ApiMusicResponse = { tracks: [], warnings: [] };

async function readError(res: Response): Promise<string> {
  const b = (await res.json().catch(() => ({}))) as Partial<ApiErrorResponse>;
  return typeof b.error === "string" && b.error.trim()
    ? b.error
    : `Failed to load music (HTTP ${res.status})`;
}

export function useMusic(): MusicState {
  const [data, setData] = useState(EMPTY);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const acRef = useRef<AbortController | null>(null);

  const runLoad = useCallback(async () => {
    acRef.current?.abort();
    const ac = new AbortController();
    acRef.current = ac;
    const stale = () => acRef.current !== ac || ac.signal.aborted;
    try {
      const init = { cache: "no-store" as const, signal: ac.signal };
      const res = await fetch("/api/music", init);
      if (stale()) return;
      if (!res.ok) {
        const msg = await readError(res);
        if (!stale()) setError(msg);
        return;
      }
      const next = (await res.json()) as ApiMusicResponse;
      if (stale()) return;
      setData({ tracks: next.tracks ?? [], warnings: next.warnings ?? [] });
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
    void (async () => runLoad())();
    return () => {
      acRef.current?.abort();
      acRef.current = null;
    };
  }, [runLoad]);

  return { ...data, isLoading, error, refresh };
}
