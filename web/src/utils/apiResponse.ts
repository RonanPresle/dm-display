import {
  apiErrorResponseSchema,
  apiWriteErrorResponseSchema,
  type ValidationWarning,
} from "@dm-display/shared";
import { NETWORK_ERRORS, type LoadError } from "../i18n/catalog";

/**
 * The `fetch` the API loads go through: the browser's by default, a fake in
 * tests. Pass one with a stable identity; a new one reloads the resource.
 */
export type Fetch = (url: string, init: RequestInit) => Promise<Response>;

/** The code of an error body, else a fallback naming the HTTP status. */
function readApiError(status: number, errorBody: unknown): LoadError {
  const body = apiErrorResponseSchema.safeParse(errorBody);
  if (!body.success)
    return { code: NETWORK_ERRORS.httpError, params: { status } };
  return body.data.error;
}

export type Schema<T> = {
  safeParse: (v: unknown) => { success: true; data: T } | { success: false };
};
export type ApiBody<T> =
  { ok: true; data: T } | { ok: false; error: LoadError };

function parseJson(text: unknown): unknown {
  try {
    return typeof text === "string" ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}

/** A reply of the API client: a success body as text, or the error body. */
export type ApiReply = { data?: unknown; error?: unknown; response: Response };

export function readReply<T>(
  { data, error, response }: ApiReply,
  schema: Schema<T>,
): ApiBody<T> {
  if (!response.ok)
    return { ok: false, error: readApiError(response.status, error) };
  const body = schema.safeParse(parseJson(data));
  return body.success
    ? { ok: true, data: body.data }
    : {
        ok: false,
        error: { code: NETWORK_ERRORS.invalidResponse, params: {} },
      };
}

/**
 * Why a write was refused. `issues` come with a body failing its schema, their
 * `path` a JSON Pointer into the body sent. `etag` is the entry's current one,
 * when it changed since it was read (412).
 */
export type Refusal = {
  error: LoadError;
  issues: readonly ValidationWarning[];
  etag: string | null;
};

export type WriteReply<T> =
  { ok: true; data: T } | { ok: false; refusal: Refusal };

export function readWriteReply<T>(
  reply: ApiReply,
  schema: Schema<T>,
): WriteReply<T> {
  const read = readReply(reply, schema);
  if (read.ok) return read;
  const body = apiWriteErrorResponseSchema.safeParse(reply.error);
  return {
    ok: false,
    refusal: {
      error: read.error,
      issues: (body.success && body.data.issues) || [],
      etag: reply.response.headers.get("ETag"),
    },
  };
}

/** How a load ended: "superseded" when a newer load replaced it. */
export type LoadOutcome = "ok" | "failed" | "superseded";
