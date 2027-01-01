import type { ValidationWarning } from "@dm-display/shared";
import type { FileCode } from "../storage/paths.ts";
import type { StaleWrite } from "../storage/writer.ts";

/** Every code a domain Result may fail with; `http/` maps each to a status. */
export type DomainCode =
  | FileCode
  | "officialReadOnly"
  | "idTaken"
  | "invalidEntries"
  | "imageTypeMismatch"
  | "payloadTooLarge"
  | StaleWrite["code"];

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

/** Why an entry was not written; a stale write carries the current ETag. */
export type WriteFailure =
  | {
      ok: false;
      code:
        | "notFound"
        | "forbidden"
        | "officialReadOnly"
        | "idTaken"
        | "invalidEntries";
    }
  | StaleWrite;

/** What a write gives: the entry as saved, and its new ETag. */
export type Saved<T> = {
  ok: true;
  entity: T;
  etag: string;
  warnings: ValidationWarning[];
};
