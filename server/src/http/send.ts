/**
 * JSON responses and the only table from error code to status (ADR 0007).
 */
import type { ServerResponse } from "node:http";
import type { ApiError, ValidationWarning } from "@dm-display/shared";
import type { DomainCode } from "../domain/result.ts";
import { apiError } from "../storage/errors.ts";
import type { DataDirCode } from "../storage/layout.ts";

/** Every code the server answers with: a new one must get a status below. */
type SentCode =
  | DomainCode
  | DataDirCode
  | "invalidPath"
  | "unsupportedMediaType"
  | "methodNotAllowed"
  | "invalidBody"
  | "preconditionRequired"
  | "internalError";

const STATUS: Readonly<Record<SentCode, number>> = {
  invalidPath: 400,
  invalidBody: 400,
  forbidden: 403,
  officialReadOnly: 403,
  notFound: 404,
  methodNotAllowed: 405,
  idTaken: 409,
  invalidEntries: 409,
  preconditionFailed: 412,
  preconditionRequired: 428,
  unsupportedMediaType: 415,
  imageTypeMismatch: 415,
  payloadTooLarge: 413,
  internalError: 500,
  dataDirNotConfigured: 503,
  dataDirMissing: 503,
  dataDirNotDirectory: 503,
  dataDirUnreadable: 503,
};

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
export const sendError = (
  res: ServerResponse,
  error: ApiError & { code: SentCode },
  headers: Record<string, string>,
) => send(res, STATUS[error.code], { error }, headers);

/** An error whose code takes no params. */
export const fail = (res: ServerResponse, code: SentCode) =>
  sendError(res, apiError(code, {}), {});

/** A refused upload, whose one issue is the whole body's (ADR 0003). */
export const sendRefused = (
  res: ServerResponse,
  error: ApiError & { code: SentCode },
) => send(res, STATUS[error.code], { error, issues: [{ path: "", ...error }] });

/** A body that fails its schema, one issue per fault. */
export const sendInvalid = (res: ServerResponse, issues: ValidationWarning[]) =>
  send(res, STATUS.invalidBody, {
    error: apiError("invalidBody", {}),
    issues,
  });
