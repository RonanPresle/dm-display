import type { ErrorCode, ValidationWarning } from "@dm-display/shared";

/** What reading one entry gives (ADR 0007); an Official entry has no ETag. */
export type EntryResult<T> =
  | {
      ok: true;
      entity: T;
      etag: string | undefined;
      warnings: ValidationWarning[];
    }
  | { ok: false; code: ErrorCode };

export const notFound = { ok: false, code: "notFound" } as const;
