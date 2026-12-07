import {
  apiDataResponseSchema,
  type ApiDataResponse,
  type NpcRecord,
  type SharedRules,
  type TalentRecord,
  type ValidationWarning,
  type WorldSummary,
} from "@dm-display/shared";
import { useMemo } from "react";
import type { LoadOutcome } from "../utils/apiResponse";
import { createRuleLookup, type RuleLookup } from "../utils/ruleLookup";
import { createTalentLookup, type TalentLookup } from "../utils/talentLookup";
import { useApiResource } from "./useApiResource";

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
  refresh: () => Promise<LoadOutcome>;
};

const EMPTY: ApiDataResponse = {
  worlds: [],
  npcs: [],
  rules: {},
  talents: [],
  warnings: [],
};

export function useDmData(): DmDataState {
  const { data, isLoading, error, refresh } = useApiResource(
    "/api/data",
    apiDataResponseSchema,
    "data",
    EMPTY,
  );
  const ruleLookup = useMemo(() => createRuleLookup(data.rules), [data.rules]);
  const talentLookup = useMemo(
    () => createTalentLookup(data.talents),
    [data.talents],
  );

  return { ...data, ruleLookup, talentLookup, isLoading, error, refresh };
}
