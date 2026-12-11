import {
  apiWorldsResponseSchema,
  type ApiWorldsResponse,
} from "@dm-display/shared";
import type { LoadOutcome } from "../utils/apiResponse";
import { useApiResource } from "./useApiResource";

export type WorldsState = ApiWorldsResponse & {
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<LoadOutcome>;
};

const EMPTY: ApiWorldsResponse = { worlds: [], warnings: [] };

/** The Worlds of DATA_DIR; its error is the shell's DATA_DIR banner. */
export function useWorlds(): WorldsState {
  const { data, ...load } = useApiResource(
    "/api/worlds",
    apiWorldsResponseSchema,
    "Worlds",
    EMPTY,
  );
  return { ...data, ...load };
}
