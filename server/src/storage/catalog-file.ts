import { lstat } from "node:fs/promises";
import { join } from "node:path";
import {
  catalogFileShellSchema,
  type ValidationWarning,
} from "@dm-display/shared";
import { errCode } from "./errors.ts";
import { entryEtag } from "./etag.ts";
import { readJsonFile } from "./json-file.ts";
import {
  fileWarning,
  schemaWarnings,
  warning,
  type SchemaIssue,
} from "./warnings.ts";

/** The part of a zod schema the reader uses to check one entry. */
export type EntrySchema<T> = {
  safeParse(
    input: unknown,
  ):
    | { success: true; data: T }
    | { success: false; error: { readonly issues: readonly SchemaIssue[] } };
};

/**
 * A valid entry of a catalog file, its index in the file's `entries` and the
 * ETag of what is stored there.
 */
export type CatalogEntry<T> = { value: T; index: number; etag: string };

export type CatalogFile<T> = {
  entries: CatalogEntry<T>[];
  warnings: ValidationWarning[];
};

const none = <T>(...warnings: ValidationWarning[]): CatalogFile<T> => ({
  entries: [],
  warnings,
});

/**
 * Reads the `{ entries: [...] }` catalog file at `relPath` (relative to
 * DATA_DIR, as warnings name it). A missing file has no entries and no
 * warning. A file that is not a regular file, cannot be read, is not JSON or
 * not that shape gives one warning and no entries. Each entry is checked with
 * `entrySchema`: a bad one costs only itself, with warnings on its fields.
 */
export async function readCatalogFile<T>(
  dataDir: string,
  relPath: string,
  entrySchema: EntrySchema<T>,
): Promise<CatalogFile<T>> {
  const path = join(dataDir, relPath);
  let raw: unknown;
  try {
    if (!(await lstat(path)).isFile())
      return none(warning(relPath, "notAFile", {}));
    raw = await readJsonFile(path);
  } catch (err) {
    return errCode(err) === "ENOENT" ? none() : none(fileWarning(relPath, err));
  }
  if (Array.isArray(raw))
    return none(warning(relPath, "catalogFileIsArray", {}));
  const file = catalogFileShellSchema.safeParse(raw);
  if (!file.success) return none(...schemaWarnings(relPath, file.error, []));
  const entries: CatalogEntry<T>[] = [];
  const warnings: ValidationWarning[] = [];
  for (const [index, item] of file.data.entries.entries()) {
    const p = entrySchema.safeParse(item);
    if (p.success)
      entries.push({ value: p.data, index, etag: entryEtag(item) });
    else warnings.push(...schemaWarnings(relPath, p.error, ["entries", index]));
  }
  return { entries, warnings };
}
