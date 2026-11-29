import type {
  ApiDataResponse,
  ApiErrorResponse,
  NpcRecord,
  ValidationWarning,
  WorldSummary,
} from "@dm-display/shared";
import { useCallback, useEffect, useState } from "react";

export type DmDataState = {
  worlds: WorldSummary[];
  npcs: NpcRecord[];
  warnings: ValidationWarning[];
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
};

const EMPTY_DATA: ApiDataResponse = { worlds: [], npcs: [], warnings: [] };

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as Partial<ApiErrorResponse>;
    if (typeof body.error === "string" && body.error.trim()) return body.error;
  } catch {
    // Fall back to HTTP status when error body is not JSON.
  }
  return `Failed to load data (HTTP ${response.status})`;
}

type LoadResult =
  { ok: true; data: ApiDataResponse } | { ok: false; error: string };

async function fetchDmData(): Promise<LoadResult> {
  try {
    const response = await fetch("/api/data", { cache: "no-store" });
    if (!response.ok)
      return { ok: false, error: await readErrorMessage(response) };
    return { ok: true, data: (await response.json()) as ApiDataResponse };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to load data",
    };
  }
}

export function useDmData(): DmDataState {
  const [data, setData] = useState<ApiDataResponse>(EMPTY_DATA);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const runLoad = useCallback(async () => {
    const result = await fetchDmData();
    if (result.ok) {
      setData(result.data);
      setError(null);
    } else {
      setError(result.error);
    }
    setIsLoading(false);
  }, []);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    await runLoad();
  }, [runLoad]);

  useEffect(() => {
    void (async () => {
      await runLoad();
    })();
  }, [runLoad]);

  return { ...data, isLoading, error, refresh };
}
