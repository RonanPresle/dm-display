/** What the catalog and document writers share: the data a write starts from. */
import { lstat } from "node:fs/promises";
import {
  catalogFileShellSchema,
  type ValidationWarning,
} from "@dm-display/shared";
import type { EntrySchema } from "./catalog-file.ts";
import { errCode } from "./errors.ts";
import { readJsonFile } from "./json-file.ts";
import { fileWarning, warning } from "./warnings.ts";

/** A file the writer will not overwrite, with what is wrong with it. */
export class BrokenFileError extends Error {
  readonly warning: ValidationWarning;
  constructor(warning: ValidationWarning) {
    super(`Cannot write over ${warning.path}: ${warning.code}`);
    this.warning = warning;
  }
}

export type Written = { ok: true; etag: string };
export type NotFound = { ok: false; code: "notFound" };

/** The parsed file, or `undefined` when there is none. */
export async function readStored(path: string, relPath: string) {
  try {
    if (!(await lstat(path)).isFile())
      throw new BrokenFileError(warning(relPath, "notAFile", {}));
    return { raw: await readJsonFile(path) };
  } catch (err) {
    if (err instanceof BrokenFileError) throw err;
    if (errCode(err) === "ENOENT") return undefined;
    throw new BrokenFileError(fileWarning(relPath, err));
  }
}

/** A catalog as stored: every key and entry, known or not. */
export type Catalog = { doc: object; entries: unknown[] };

/** `raw` as a catalog, or `undefined` when it has not that shape. */
export function asCatalog(raw: unknown): Catalog | undefined {
  const shell = catalogFileShellSchema.safeParse(raw);
  return shell.success && typeof raw === "object" && raw !== null
    ? { doc: raw, entries: shell.data.entries }
    : undefined;
}

/** The entry as it is written: schema field order, unknown keys dropped. */
export function toStore<T>(schema: EntrySchema<T>, value: unknown): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success) throw new Error("Entry to write fails its schema");
  return parsed.data;
}
