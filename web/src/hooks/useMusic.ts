import type {
  ApiErrorResponse,
  ApiMusicResponse,
  MusicTrack,
  ValidationWarning,
} from "@dm-display/shared";
import { useCallback, useEffect, useState } from "react";

export type MusicState = {
  tracks: MusicTrack[];
  warnings: ValidationWarning[];
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
};

const EMPTY: ApiMusicResponse = { tracks: [], warnings: [] };

async function readError(res: Response): Promise<string> {
  const body = (await res
    .json()
    .catch(() => ({}))) as Partial<ApiErrorResponse>;
  return typeof body.error === "string" && body.error.trim()
    ? body.error
    : `Failed to load music (HTTP ${res.status})`;
}

export function useMusic(): MusicState {
  const [data, setData] = useState(EMPTY);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const runLoad = useCallback(async () => {
    try {
      const res = await fetch("/api/music", { cache: "no-store" });
      if (!res.ok) {
        setError(await readError(res));
        return;
      }
      const next = (await res.json()) as ApiMusicResponse;
      setData({ tracks: next.tracks ?? [], warnings: next.warnings ?? [] });
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load music");
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    await runLoad();
  }, [runLoad]);

  useEffect(() => {
    void (async () => runLoad())();
  }, [runLoad]);

  return { ...data, isLoading, error, refresh };
}
