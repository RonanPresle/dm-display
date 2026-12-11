import {
  apiTalentsResponseSchema,
  type ApiTalentsResponse,
} from "@dm-display/shared";
import type { LoadOutcome } from "../utils/apiResponse";
import { useApiResource } from "./useApiResource";

export type TalentsState = ApiTalentsResponse & {
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<LoadOutcome>;
};

const EMPTY: ApiTalentsResponse = { talents: [], warnings: [] };

/** Every talent; its error shows inside the Pages that cite talents. */
export function useTalents(): TalentsState {
  const { data, ...load } = useApiResource(
    "/api/talents",
    apiTalentsResponseSchema,
    "talents",
    EMPTY,
  );
  return { ...data, ...load };
}
