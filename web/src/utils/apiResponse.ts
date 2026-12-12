import { apiErrorResponseSchema } from "@dm-display/shared";
import { fr, translateError } from "../i18n/catalog";

/** The catalog text of a coded error body, else a fallback naming the status. */
export async function readApiError(res: Response) {
  const body = apiErrorResponseSchema.safeParse(
    await res.json().catch(() => null),
  );
  if (!body.success) return fr.load.httpError(res.status);
  const { code, params } = body.data.error;
  return translateError(fr, code, params);
}

export type Schema<T> = {
  safeParse: (v: unknown) => { success: true; data: T } | { success: false };
};
export type ApiBody<T> = { ok: true; data: T } | { ok: false; error: string };

export async function parseApiBody<T>(
  res: Response,
  schema: Schema<T>,
): Promise<ApiBody<T>> {
  const body = schema.safeParse(await res.json().catch(() => null));
  return body.success
    ? { ok: true, data: body.data }
    : { ok: false, error: fr.load.invalidResponse };
}

/** How a load ended: "superseded" when a newer load replaced it. */
export type LoadOutcome = "ok" | "failed" | "superseded";
