import type { ApiError, ErrorCode, ErrorParams } from "@dm-display/shared";

export const errMsg = (e: unknown): string =>
  e instanceof Error ? e.message : String(e);

export const errCode = (e: unknown): string | undefined =>
  e instanceof Error && "code" in e && typeof e.code === "string"
    ? e.code
    : undefined;

/** An API error whose params are checked against its code (ADR 0003). */
export const apiError = <C extends ErrorCode>(
  code: C,
  params: ErrorParams<C>,
): ApiError & { code: C } => ({ code, params });
