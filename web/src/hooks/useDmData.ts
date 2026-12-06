import {
  apiDataResponseSchema,
  type ApiDataResponse,
  type NpcRecord,
  type SharedRules,
  type TalentRecord,
  type ValidationWarning,
  type WorldSummary,
} from "@dm-display/shared";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { parseApiBody, readApiError } from "../utils/apiResponse";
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
        const msg = await readApiError(res, "data");
        if (!stale()) setError(msg);
        return;
      }
      const body = await parseApiBody(res, apiDataResponseSchema, "data");
      if (stale()) return;
      if (!body.ok) return setError(body.error);
      setData(body.data);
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
