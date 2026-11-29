import type {
  ApiDataResponse,
  ApiErrorResponse,
  NpcRecord,
  ValidationWarning,
  WorldSummary,
} from "@dm-display/shared";
import { useEffect, useState } from "react";

export type DmDataState = {
  worlds: WorldSummary[];
  npcs: NpcRecord[];
  warnings: ValidationWarning[];
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
};

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as Partial<ApiErrorResponse>;
    if (typeof body.error === "string" && body.error.trim()) {
      return body.error;
    }
  } catch {
    // Fall back to HTTP status when error body is not JSON.
  }
  return `Failed to load data (HTTP ${response.status})`;
}

export function useDmData(): DmDataState {
  const [worlds, setWorlds] = useState<WorldSummary[]>([]);
  const [npcs, setNpcs] = useState<NpcRecord[]>([]);
  const [warnings, setWarnings] = useState<ValidationWarning[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      const response = await fetch("/api/data", { cache: "no-store" });
      if (!response.ok) {
        setError(await readErrorMessage(response));
        setIsLoading(false);
        return;
      }
      const data = (await response.json()) as ApiDataResponse;
      setWorlds(data.worlds);
      setNpcs(data.npcs);
      setWarnings(data.warnings);
      setIsLoading(false);
    })();
  }, []);

  return {
    worlds,
    npcs,
    warnings,
    isLoading,
    error,
    refresh: async () => {},
  };
}
