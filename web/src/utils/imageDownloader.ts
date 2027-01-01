import { type Fetch, readOutcome, refused, type Refused } from "./apiResponse";

/** A refusal with no JSON body has no code; any other failure is thrown. */
function noJsonBody(err: unknown): null {
  if (err instanceof SyntaxError) return null;
  throw err;
}

const NEVER = { safeParse: () => ({ success: false as const }) };

/**
 * Reads saved images back as files, once each, so that the uploader sees the
 * same file when a save is sent again. A file that is gone is refused with
 * `missing`, which says what the GM can do about it.
 */
export function imageDownloader(missing: string) {
  const done = new Map<string, File>();
  return async (
    { url, path }: { url: string; path: string },
    fetchFn: Fetch,
  ): Promise<{ file: File } | { refused: Refused }> => {
    const known = done.get(url);
    if (known) return { file: known };
    const response = await fetchFn(url, {});
    if (response.status === 404)
      return { refused: refused(missing, { file: path }) };
    if (!response.ok) {
      const error = await response.json().catch(noJsonBody);
      const outcome = readOutcome({ response, error }, NEVER);
      if (!outcome.ok) return { refused: outcome };
    }
    const blob = await response.blob();
    const name = decodeURIComponent(url.slice(url.lastIndexOf("/") + 1));
    const file = new File([blob], name, { type: blob.type });
    done.set(url, file);
    return { file };
  };
}
