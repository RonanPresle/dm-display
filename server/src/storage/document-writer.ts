import { lstat, mkdir, readdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { EntrySchema } from "./catalog-file.ts";
import { BrokenFileError } from "./catalog-writer.ts";
import { isJsonFile } from "./dir-entries.ts";
import { errCode } from "./errors.ts";
import { entryEtag } from "./etag.ts";
import { readJsonFile } from "./json-file.ts";
import { fileWarning, warning } from "./warnings.ts";
import {
  canonicalJson,
  dataPath,
  NODE_FS,
  stale,
  TRASH,
  withFileLock,
  writeAtomic,
  type StaleWrite,
  type WriterFs,
} from "./writer.ts";

/** A file that is one entry (an NPC): read, replaced and trashed whole. */
type Written = { ok: true; etag: string };
type NotFound = { ok: false; code: "notFound" };

/** The parsed file, or `undefined` when there is none. */
async function readStored(path: string, relPath: string) {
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

/** The `$schema` of the stored file, to be kept: one is never added. */
const keptSchema = (raw: unknown) =>
  typeof raw === "object" && raw !== null && "$schema" in raw
    ? { $schema: raw.$schema }
    : {};

async function write(
  path: string,
  value: unknown,
  schema: EntrySchema<object>,
  kept: object,
  fs: WriterFs,
): Promise<Written> {
  const parsed = schema.safeParse(value);
  if (!parsed.success) throw new Error("Entry to write fails its schema");
  const doc = { ...kept, ...parsed.data };
  await writeAtomic(path, canonicalJson(doc), fs);
  return { ok: true, etag: entryEtag(doc) };
}

/** Writes a new file; `idTaken` when one is already there. */
export async function createDocument(
  dataDir: string,
  relPath: string,
  value: unknown,
  schema: EntrySchema<object>,
  fs: WriterFs = NODE_FS,
): Promise<Written | { ok: false; code: "idTaken" }> {
  const path = dataPath(dataDir, relPath);
  return withFileLock(path, async () => {
    if (await readStored(path, relPath)) return { ok: false, code: "idTaken" };
    return write(path, value, schema, {}, fs);
  });
}

/** Runs `change` under the file's lock if it still has the ETag `expected`. */
async function onDocument<R>(
  dataDir: string,
  relPath: string,
  expected: string,
  change: (path: string, raw: unknown) => Promise<R>,
): Promise<R | NotFound | StaleWrite> {
  const path = dataPath(dataDir, relPath);
  return withFileLock(path, async () => {
    const file = await readStored(path, relPath);
    if (!file) return { ok: false, code: "notFound" };
    const etag = entryEtag(file.raw);
    return etag === expected ? change(path, file.raw) : stale(etag);
  });
}

export const replaceDocument = (
  dataDir: string,
  relPath: string,
  value: unknown,
  schema: EntrySchema<object>,
  expected: string,
  fs: WriterFs = NODE_FS,
) =>
  onDocument(dataDir, relPath, expected, (path, raw) =>
    write(path, value, schema, keptSchema(raw), fs),
  );

/** Deletes a file by moving it to the same path under `.trash/`. */
export const trashDocument = (
  dataDir: string,
  relPath: string,
  expected: string,
  fs: WriterFs = NODE_FS,
) =>
  onDocument(dataDir, relPath, expected, async (path) => {
    const target = join(dataDir, TRASH, relPath);
    await mkdir(dirname(target), { recursive: true });
    await fs.rename(path, target);
    return { ok: true as const };
  });

/** The names, less `.json`, of a folder's deleted files, which stay taken. */
export async function trashedStems(dataDir: string, relDir: string) {
  dataPath(dataDir, relDir);
  try {
    const entries = await readdir(join(dataDir, TRASH, relDir), {
      withFileTypes: true,
    });
    return new Set(entries.filter(isJsonFile).map((e) => e.name.slice(0, -5)));
  } catch (err) {
    if (errCode(err) === "ENOENT") return new Set<string>();
    throw err;
  }
}
