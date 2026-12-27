/**
 * JSON responses and the only table from error code to status (ADR 0007).
 */
import type { ServerResponse } from "node:http";
import type { ApiError, ErrorCode } from "@dm-display/shared";
import { apiError } from "../storage/errors.ts";

/** A code not listed here is a 500. */
const STATUS: Readonly<Record<string, number | undefined>> = {
  invalidPath: 400,
  forbidden: 403,
  notFound: 404,
  methodNotAllowed: 405,
  unsupportedMediaType: 415,
  internalError: 500,
  dataDirNotConfigured: 503,
  dataDirMissing: 503,
  dataDirNotDirectory: 503,
  dataDirUnreadable: 503,
} satisfies Partial<Record<ErrorCode, number>>;

export function send(
  res: ServerResponse,
  status: number,
  body: unknown,
  headers: Record<string, string> = {},
) {
  res
    .writeHead(status, {
      ...headers,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    })
    .end(JSON.stringify(body));
}

/** Every error body is `{ error: { code, params } }` (ADR 0003). */
export const sendError = (res: ServerResponse, error: ApiError) =>
  send(res, STATUS[error.code] ?? 500, { error });

type HttpCode = Extract<
  ErrorCode,
  | "invalidPath"
  | "unsupportedMediaType"
  | "methodNotAllowed"
  | "notFound"
  | "internalError"
>;
export const fail = (res: ServerResponse, code: HttpCode) =>
  sendError(res, apiError(code, {}));
