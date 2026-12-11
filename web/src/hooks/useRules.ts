import {
  apiRulesResponseSchema,
  type ApiRulesResponse,
} from "@dm-display/shared";
import type { LoadOutcome } from "../utils/apiResponse";
import { useApiResource } from "./useApiResource";

export type RulesState = ApiRulesResponse & {
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<LoadOutcome>;
};

const EMPTY: ApiRulesResponse = {
  states: [],
  qualities: [],
  criticalInjuries: [],
  warnings: [],
};

/** The fixed rule files; its error shows inside the Pages that cite rules. */
export function useRules(): RulesState {
  const { data, ...load } = useApiResource(
    "/api/rules",
    apiRulesResponseSchema,
    "rules",
    EMPTY,
  );
  return { ...data, ...load };
}
