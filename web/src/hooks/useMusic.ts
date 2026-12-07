import {
  apiMusicResponseSchema,
  type ApiMusicResponse,
} from "@dm-display/shared";
import type { LoadOutcome } from "../utils/apiResponse";
import { useApiResource } from "./useApiResource";

export type MusicState = ApiMusicResponse & {
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<LoadOutcome>;
};

const EMPTY: ApiMusicResponse = { tracks: [], warnings: [] };

export function useMusic(): MusicState {
  const { data, ...load } = useApiResource(
    "/api/music",
    apiMusicResponseSchema,
    "music",
    EMPTY,
  );
  return { ...data, ...load };
}
