import type {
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

export function useMusic(): MusicState {
  const [data, setData] = useState(EMPTY);
  const [isLoading, setIsLoading] = useState(true);
  const [error] = useState<string | null>(null);

  const runLoad = useCallback(async () => {
    const res = await fetch("/api/music", { cache: "no-store" });
    const next = (await res.json()) as ApiMusicResponse;
    setData({ tracks: next.tracks ?? [], warnings: next.warnings ?? [] });
    setIsLoading(false);
  }, []);

  const refresh = useCallback(async () => {}, []);

  useEffect(() => {
    void (async () => runLoad())();
  }, [runLoad]);

  return { ...data, isLoading, error, refresh };
}
