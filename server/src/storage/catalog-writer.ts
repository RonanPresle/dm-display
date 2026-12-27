import { lstat } from "node:fs/promises";
import { join } from "node:path";
import {
  catalogFileShellSchema,
  type ValidationWarning,
} from "@dm-display/shared";
import type { EntrySchema } from "./catalog-file.ts";
import { errCode } from "./errors.ts";
import { entryEtag, fileEtag } from "./etag.ts";
import { readJsonFile } from "./json-file.ts";
import { fileWarning, schemaWarnings, warning } from "./warnings.ts";
import {
  canonicalJson,
  dataPath,
  NODE_FS,
  readBytes,
  stale,
  TRASH,
  withFileLock,
  writeAtomic,
  type StaleWrite,
  type WriterFs,
} from "./writer.ts";

/** A catalog the writer will not overwrite, with what is wrong with it. */
export class BrokenFileError extends Error {
  readonly warning: ValidationWarning;
  constructor(warning: ValidationWarning) {
    super(`Cannot write over ${warning.path}: ${warning.code}`);
    this.warning = warning;
  }
}

type Written = { ok: true; etag: string };
type NotFound = { ok: false; code: "notFound" };
type Identified = EntrySchema<{ id: string }>;
/** The file as stored: every key and entry, known or not. */
type Catalog = { doc: object; entries: unknown[] };

async function readCatalog(
  path: string,
  relPath: string,
): Promise<Catalog | undefined> {
  let raw: unknown;
  try {
    if (!(await lstat(path)).isFile())
      throw new BrokenFileError(warning(relPath, "notAFile", {}));
    raw = await readJsonFile(path);
  } catch (err) {
    if (err instanceof BrokenFileError) throw err;
    if (errCode(err) === "ENOENT") return undefined;
    throw new BrokenFileError(fileWarning(relPath, err));
  }
  if (Array.isArray(raw))
    throw new BrokenFileError(warning(relPath, "catalogFileIsArray", {}));
  const shell = catalogFileShellSchema.safeParse(raw);
  if (shell.success && typeof raw === "object" && raw !== null)
    return { doc: raw, entries: shell.data.entries };
  const [first] = shell.error ? schemaWarnings(relPath, shell.error, []) : [];
  throw new BrokenFileError(first ?? warning(relPath, "fileNotObject", {}));
}

const save = (path: string, { doc, entries }: Catalog, fs: WriterFs) =>
  writeAtomic(path, canonicalJson({ ...doc, entries }), fs);

/** The entry as it is written: schema field order, unknown keys dropped. */
function stored<T>(schema: EntrySchema<T>, value: unknown): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success) throw new Error("Entry to write fails its schema");
  return parsed.data;
}

const rawId = (entry: unknown) =>
  typeof entry === "object" &&
  entry !== null &&
  "id" in entry &&
  typeof entry.id === "string"
    ? entry.id.trim().toLowerCase()
    : undefined;

/** Adds `value` at the end of the catalog, creating the file if missing. */
export async function appendEntry(
  dataDir: string,
  relPath: string,
  value: unknown,
  schema: Identified,
  fs: WriterFs = NODE_FS,
): Promise<Written | { ok: false; code: "idTaken" }> {
  const path = dataPath(dataDir, relPath);
  const entry = stored(schema, value);
  return withFileLock(path, async () => {
    const file = (await readCatalog(path, relPath)) ?? { doc: {}, entries: [] };
    if (file.entries.some((e) => rawId(e) === entry.id))
      return { ok: false, code: "idTaken" };
    await save(path, { ...file, entries: [...file.entries, entry] }, fs);
    return { ok: true, etag: entryEtag(entry) };
  });
}

/**
 * Runs `change` under the file's lock on the entry `id`, the one the reader
 * shows, if it still has the ETag `expected`.
 */
async function onEntry<R>(
  dataDir: string,
  relPath: string,
  id: string,
  schema: Identified,
  expected: string,
  change: (path: string, file: Catalog, index: number) => Promise<R>,
): Promise<R | NotFound | StaleWrite> {
  const path = dataPath(dataDir, relPath);
  return withFileLock(path, async () => {
    const file = await readCatalog(path, relPath);
    const index =
      file?.entries.findIndex((e) => {
        const p = schema.safeParse(e);
        return p.success && p.data.id === id;
      }) ?? -1;
    if (!file || index < 0) return { ok: false, code: "notFound" };
    const etag = entryEtag(file.entries[index]);
    return etag === expected ? change(path, file, index) : stale(etag);
  });
}

/** Swaps the entry `id` for `value`, whose id must be the same. */
export async function replaceEntry(
  dataDir: string,
  relPath: string,
  id: string,
  value: unknown,
  schema: Identified,
  expected: string,
  fs: WriterFs = NODE_FS,
) {
  const entry = stored(schema, value);
  if (entry.id !== id) throw new Error("An entry's id never changes");
  return onEntry(
    dataDir,
    relPath,
    id,
    schema,
    expected,
    async (path, file, index): Promise<Written> => {
      await save(
        path,
        { ...file, entries: file.entries.with(index, entry) },
        fs,
      );
      return { ok: true, etag: entryEtag(entry) };
    },
  );
}

/** Removes the entry `id` for good: the source side of a move. */
export const removeEntry = (
  dataDir: string,
  relPath: string,
  id: string,
  schema: Identified,
  expected: string,
  fs: WriterFs = NODE_FS,
) =>
  onEntry(dataDir, relPath, id, schema, expected, async (path, file, index) => {
    const entries = file.entries.toSpliced(index, 1);
    await save(path, { ...file, entries }, fs);
    return { ok: true as const };
  });

/**
 * Deletes the entry `id`: appends it to the catalog at the same path under
 * `.trash/`, then removes it, so a failure between the two loses nothing.
 */
export const trashEntry = (
  dataDir: string,
  relPath: string,
  id: string,
  schema: Identified,
  expected: string,
  fs: WriterFs = NODE_FS,
) =>
  onEntry(dataDir, relPath, id, schema, expected, async (path, file, index) => {
    const trashPath = join(dataDir, TRASH, relPath);
    await withFileLock(trashPath, async () => {
      const trash = (await readCatalog(trashPath, `${TRASH}/${relPath}`)) ?? {
        doc: {},
        entries: [],
      };
      const entries = [...trash.entries, file.entries[index]];
      await save(trashPath, { ...trash, entries }, fs);
    });
    const entries = file.entries.toSpliced(index, 1);
    await save(path, { ...file, entries }, fs);
    return { ok: true as const };
  });

/** The ids of the deleted entries of a catalog, which stay taken. */
export async function trashedIds(dataDir: string, relPath: string) {
  dataPath(dataDir, relPath);
  const trash = await readCatalog(
    join(dataDir, TRASH, relPath),
    `${TRASH}/${relPath}`,
  );
  return new Set(trash?.entries.map(rawId).filter((id) => id !== undefined));
}

/**
 * Replaces the whole list of a catalog (a track list), keeping its other
 * keys, if the file still has the ETag `expected` (`null`: no file yet).
 */
export async function replaceEntries(
  dataDir: string,
  relPath: string,
  values: readonly unknown[],
  schema: EntrySchema<unknown>,
  expected: string | null,
  fs: WriterFs = NODE_FS,
): Promise<Written | StaleWrite> {
  const path = dataPath(dataDir, relPath);
  const entries = values.map((value) => stored(schema, value));
  return withFileLock(path, async () => {
    const bytes = await readBytes(path);
    const etag = bytes === undefined ? null : fileEtag(bytes);
    if (etag !== expected) return stale(etag);
    const file = await readCatalog(path, relPath);
    const data = canonicalJson({ ...file?.doc, entries });
    await writeAtomic(path, data, fs);
    return { ok: true, etag: fileEtag(data) };
  });
}
