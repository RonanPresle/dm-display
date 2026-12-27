import type { ValidationWarning } from "@dm-display/shared";
import type { FileCode } from "../storage/paths.ts";

/** Every code a domain Result may fail with; `http/` maps each to a status. */
export type DomainCode = FileCode;

/** What reading one entry gives (ADR 0007); an Official entry has no ETag. */
export type EntryResult<T> =
  | {
      ok: true;
      entity: T;
      etag: string | undefined;
      warnings: ValidationWarning[];
    }
  | { ok: false; code: DomainCode };

export const notFound = { ok: false, code: "notFound" } as const;
