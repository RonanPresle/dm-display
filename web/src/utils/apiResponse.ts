import { apiErrorResponseSchema } from "@dm-display/shared";
import { NETWORK_ERRORS, type LoadError } from "../i18n/catalog";

/**
 * The `fetch` the API loads go through: the browser's by default, a fake in
 * tests. Pass one with a stable identity; a new one reloads the resource.
 */
export type Fetch = (url: string, init: RequestInit) => Promise<Response>;

/** The code of an error body, else a fallback naming the HTTP status. */
export async function readApiError(res: Response): Promise<LoadError> {
  const body = apiErrorResponseSchema.safeParse(
    await res.json().catch(() => null),
  );
  if (!body.success)
    return { code: NETWORK_ERRORS.httpError, params: { status: res.status } };
  return body.data.error;
}

export type Schema<T> = {
  safeParse: (v: unknown) => { success: true; data: T } | { success: false };
};
export type ApiBody<T> =
  { ok: true; data: T } | { ok: false; error: LoadError };

export async function parseApiBody<T>(
  res: Response,
  schema: Schema<T>,
): Promise<ApiBody<T>> {
  const body = schema.safeParse(await res.json().catch(() => null));
  return body.success
    ? { ok: true, data: body.data }
    : {
        ok: false,
        error: { code: NETWORK_ERRORS.invalidResponse, params: {} },
      };
}

/** How a load ended: "superseded" when a newer load replaced it. */
export type LoadOutcome = "ok" | "failed" | "superseded";
