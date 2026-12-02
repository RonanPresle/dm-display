import type {
  ApiDataResponse,
  ApiErrorResponse,
  NpcRecord,
  SharedRules,
  TalentRecord,
  ValidationWarning,
  WorldSummary,
} from "@dm-display/shared";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createRuleLookup, type RuleLookup } from "../utils/ruleLookup";
import { createTalentLookup, type TalentLookup } from "../utils/talentLookup";

export type DmDataState = {
  worlds: WorldSummary[];
  npcs: NpcRecord[];
  rules: SharedRules;
  ruleLookup: RuleLookup;
  talents: TalentRecord[];
  talentLookup: TalentLookup;
  warnings: ValidationWarning[];
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
};

const EMPTY: ApiDataResponse = {
  worlds: [],
  npcs: [],
  rules: {},
  talents: [],
  warnings: [],
};

async function readError(res: Response): Promise<string> {
  const body = (await res
    .json()
    .catch(() => ({}))) as Partial<ApiErrorResponse>;
  return typeof body.error === "string" && body.error.trim()
    ? body.error
    : `Failed to load data (HTTP ${res.status})`;
}

export function useDmData(): DmDataState {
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
      const res = await fetch("/api/data", init);
      if (stale()) return;
      if (!res.ok) {
        const msg = await readError(res);
        if (!stale()) setError(msg);
        return;
      }
      const next = (await res.json()) as ApiDataResponse;
      if (stale()) return;
      setData({
        ...next,
        rules: next.rules ?? {},
        talents: next.talents ?? [],
      });
      setError(null);
    } catch (err) {
      if (!stale())
        setError(err instanceof Error ? err.message : "Failed to load data");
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

  const ruleLookup = useMemo(() => createRuleLookup(data.rules), [data.rules]);
  const talentLookup = useMemo(
    () => createTalentLookup(data.talents),
    [data.talents],
  );

  return { ...data, ruleLookup, talentLookup, isLoading, error, refresh };
}
