import {
  apiNpcsResponseSchema,
  type ApiNpcsResponse,
} from "@dm-display/shared";
import type { LoadOutcome } from "../utils/apiResponse";
import { useApiResource } from "./useApiResource";

export type NpcsState = ApiNpcsResponse & {
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<LoadOutcome>;
};

const EMPTY: ApiNpcsResponse = { npcs: [], warnings: [] };

/** Every World's NPCs; its error shows inside the NPC and Combat Pages. */
export function useNpcs(): NpcsState {
  const { data, ...load } = useApiResource(
    "/api/npcs",
    apiNpcsResponseSchema,
    "npcs",
    EMPTY,
  );
  return { ...data, ...load };
}
