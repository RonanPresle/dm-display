import { apiImageResponseSchema } from "@dm-display/shared";
import { uploadImage } from "../api/client";
import { outcomeOf, type Fetch, type Refused } from "./apiResponse";

/**
 * Uploads each picked image once per scope, so a save sent again (refused, or
 * stale) leaves no copy behind. `folder` is under the scope's `images/`.
 */
export function imageUploader(folder: string) {
  const done = new WeakMap<File, Map<string | null, string>>();
  return async (
    file: File,
    world: string | null,
    fetchFn: Fetch,
  ): Promise<{ path: string } | { refused: Refused }> => {
    const paths = done.get(file) ?? new Map<string | null, string>();
    const known = paths.get(world);
    if (known !== undefined) return { path: known };
    const sent = uploadImage(world, folder, file, fetchFn);
    const uploaded = await outcomeOf(apiImageResponseSchema)(sent);
    if (!uploaded.ok) return { refused: uploaded };
    done.set(file, paths.set(world, uploaded.data.path));
    return uploaded.data;
  };
}
