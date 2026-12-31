import { lstat, readdir } from "node:fs/promises";
import { join } from "node:path";
import type { EntrySchema } from "./catalog-file.ts";
import { isJsonFile } from "./dir-entries.ts";
import { errCode } from "./errors.ts";
import { entryEtag } from "./etag.ts";
import { readStored, toStore, type NotFound, type Written } from "./stored.ts";
import {
  canonicalJson,
  dataPath,
  ifCurrent,
  moveToTrash,
  NODE_FS,
  TRASH,
  withFileLock,
  writeAtomic,
  type StaleWrite,
  type WriterFs,
} from "./writer.ts";

/** A file that is one entry (an NPC): read, replaced and trashed whole. */

/** The `$schema` of the stored file, to be kept: one is never added. */
const keptSchema = (raw: unknown) =>
  typeof raw === "object" && raw !== null && "$schema" in raw
    ? { $schema: raw.$schema }
    : {};

async function write(
  dataDir: string,
  path: string,
  value: unknown,
  schema: EntrySchema<object>,
  kept: object,
  fs: WriterFs,
): Promise<Written> {
  const doc = { ...kept, ...toStore(schema, value) };
  await writeAtomic(dataDir, path, canonicalJson(doc), fs);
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
    return write(dataDir, path, value, schema, {}, fs);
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
    return ifCurrent(etag, expected, () => change(path, file.raw));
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
    write(dataDir, path, value, schema, keptSchema(raw), fs),
  );

/** Deletes a file by moving it to the same path under `.trash/`. */
export const trashDocument = (
  dataDir: string,
  relPath: string,
  expected: string,
  fs: WriterFs = NODE_FS,
) =>
  onDocument(dataDir, relPath, expected, async () => {
    await moveToTrash(dataDir, relPath, fs);
    return { ok: true as const };
  });

/**
 * The names, less `.json`, that are taken in a folder, readable or not;
 * `undefined` when it is not a real folder (a link is never written through).
 */
export async function liveStems(dataDir: string, relDir: string) {
  const path = dataPath(dataDir, relDir);
  try {
    if (!(await lstat(path)).isDirectory()) return undefined;
    const names = await readdir(path);
    return names
      .filter((name) => name.toLowerCase().endsWith(".json"))
      .map((name) => name.slice(0, -5));
  } catch (err) {
    if (errCode(err) === "ENOENT") return [];
    throw err;
  }
}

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
