import type { ApiReply, Fetch } from "./apiResponse";

/** A refusal with no JSON body has no code; any other failure is thrown. */
function noJsonBody(err: unknown): null {
  if (err instanceof SyntaxError) return null;
  throw err;
}

/**
 * Reads saved images back as files, once each, so that the uploader sees the
 * same file when a save is sent again.
 */
export function imageDownloader() {
  const done = new Map<string, File>();
  return async (
    url: string,
    fetchFn: Fetch,
  ): Promise<{ file: File } | { refused: ApiReply }> => {
    const known = done.get(url);
    if (known) return { file: known };
    const response = await fetchFn(url, {});
    if (!response.ok) {
      const error = await response.json().catch(noJsonBody);
      return { refused: { response, error } };
    }
    const blob = await response.blob();
    const name = decodeURIComponent(url.slice(url.lastIndexOf("/") + 1));
    const file = new File([blob], name, { type: blob.type });
    done.set(url, file);
    return { file };
  };
}
