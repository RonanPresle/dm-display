import type {
  ApiDataResponse,
  ApiErrorResponse,
  NpcRecord,
  ValidationWarning,
  WorldSummary,
} from "@dm-display/shared";
import { useCallback, useEffect, useRef, useState } from "react";

export type DmDataState = {
  worlds: WorldSummary[];
  npcs: NpcRecord[];
  warnings: ValidationWarning[];
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
};

const EMPTY_DATA: ApiDataResponse = { worlds: [], npcs: [], warnings: [] };

async function readError(response: Response): Promise<string> {
  try {
    const { error } = (await response.json()) as Partial<ApiErrorResponse>;
    if (typeof error === "string" && error.trim()) return error;
  } catch {
    // Fall back to HTTP status when error body is not JSON.
  }
  return `Failed to load data (HTTP ${response.status})`;
}

export function useDmData(): DmDataState {
  const [data, setData] = useState<ApiDataResponse>(EMPTY_DATA);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const seqRef = useRef(0);

  const runLoad = useCallback(async () => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    const seq = ++seqRef.current;
    const isStale = () => seq !== seqRef.current || controller.signal.aborted;
    try {
      const response = await fetch("/api/data", {
        cache: "no-store",
        signal: controller.signal,
      });
      if (isStale()) return;
      if (!response.ok) {
        const message = await readError(response);
        if (!isStale()) setError(message);
        return;
      }
      const next = (await response.json()) as ApiDataResponse;
      if (isStale()) return;
      setData(next);
      setError(null);
    } catch (err) {
      if (isStale()) return;
      setError(err instanceof Error ? err.message : "Failed to load data");
    } finally {
      if (!isStale()) setIsLoading(false);
    }
  }, []);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    await runLoad();
  }, [runLoad]);

  useEffect(() => {
    void (async () => {
      await runLoad();
    })();
    return () => {
      seqRef.current += 1;
      controllerRef.current?.abort();
    };
  }, [runLoad]);

  return { ...data, isLoading, error, refresh };
}
