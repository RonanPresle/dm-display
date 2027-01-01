import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { catalogFileShellSchema } from "@dm-display/shared";
import type { EntrySchema } from "./catalog-file.ts";
import { entryEtag, fileEtag } from "./etag.ts";
import {
  asCatalog,
  BrokenFileError,
  readStored,
  toStore,
  type Catalog,
  type NotFound,
  type Written,
} from "./stored.ts";
import { schemaWarnings, warning } from "./warnings.ts";
import {
  canonicalJson,
  currentFileEtag,
  dataPath,
  ifCurrent,
  NODE_FS,
  TRASH,
  withFileLock,
  writeAtomic,
  type StaleWrite,
  type WriterFs,
} from "./writer.ts";

type Identified = EntrySchema<{ id: string }>;

async function readCatalog(
  path: string,
  relPath: string,
): Promise<Catalog | undefined> {
  const file = await readStored(path, relPath);
  if (!file) return undefined;
  const catalog = asCatalog(file.raw);
  if (catalog) return catalog;
  if (Array.isArray(file.raw))
    throw new BrokenFileError(warning(relPath, "catalogFileIsArray", {}));
  const shell = catalogFileShellSchema.safeParse(file.raw);
  const [first] = shell.error ? schemaWarnings(relPath, shell.error, []) : [];
  throw new BrokenFileError(first ?? warning(relPath, "fileNotObject", {}));
}

const save = (
  dataDir: string,
  path: string,
  { doc, entries }: Catalog,
  fs: WriterFs,
) => writeAtomic(dataDir, path, canonicalJson({ ...doc, entries }), fs);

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
  const entry = toStore(schema, value);
  return withFileLock(path, async () => {
    const file = (await readCatalog(path, relPath)) ?? { doc: {}, entries: [] };
    if (file.entries.some((e) => rawId(e) === entry.id))
      return { ok: false, code: "idTaken" };
    await save(
      dataDir,
      path,
      { ...file, entries: [...file.entries, entry] },
      fs,
    );
    return { ok: true, etag: entryEtag(entry) };
  });
}

/** One entry of a catalog, as a write names it. */
export type EntryTarget<T extends { id: string }> = {
  dataDir: string;
  /** The catalog, relative to DATA_DIR. */
  relPath: string;
  id: string;
  schema: EntrySchema<T>;
  /**
   * Which valid entries the reader lists, so that a write and a read agree on
   * the entry: `everyEntry`, or `hasImage` for Illustrations.
   */
  shows: (entry: T) => Promise<boolean>;
  /** The ETag the entry must still have. */
  expected: string;
  fs?: WriterFs;
};

export const everyEntry = () => Promise.resolve(true);

/** Where the target entry is: the first one listed, else the first; -1 if none. */
async function entryIndex<T extends { id: string }>(
  entries: unknown[],
  { id, schema, shows }: EntryTarget<T>,
) {
  let unlisted = -1;
  for (const [index, entry] of entries.entries()) {
    const p = schema.safeParse(entry);
    if (!p.success || p.data.id !== id) continue;
    if (await shows(p.data)) return index;
    if (unlisted < 0) unlisted = index;
  }
  return unlisted;
}

/**
 * Runs `change` under the file's lock on the target entry, the one the reader
 * shows, if it still has the expected ETag.
 */
async function onEntry<T extends { id: string }, R>(
  target: EntryTarget<T>,
  change: (path: string, file: Catalog, index: number) => Promise<R>,
): Promise<R | NotFound | StaleWrite> {
  const { dataDir, relPath, expected } = target;
  const path = dataPath(dataDir, relPath);
  return withFileLock(path, async () => {
    const file = await readCatalog(path, relPath);
    const index = file ? await entryIndex(file.entries, target) : -1;
    if (!file || index < 0) return { ok: false, code: "notFound" };
    const etag = entryEtag(file.entries[index]);
    return ifCurrent(etag, expected, () => change(path, file, index));
  });
}

/** Whether the target entry is still there with the expected ETag. */
export const checkEntry = <T extends { id: string }>(target: EntryTarget<T>) =>
  onEntry(target, () => Promise.resolve({ ok: true as const }));

/** Swaps the target entry for `value`, whose id must be the same. */
export async function replaceEntry<T extends { id: string }>(
  target: EntryTarget<T>,
  value: unknown,
) {
  const entry = toStore(target.schema, value);
  if (entry.id !== target.id) throw new Error("An entry's id never changes");
  return onEntry(target, async (path, file, index): Promise<Written> => {
    const entries = file.entries.with(index, entry);
    await save(
      target.dataDir,
      path,
      { ...file, entries },
      target.fs ?? NODE_FS,
    );
    return { ok: true, etag: entryEtag(entry) };
  });
}

/** Removes the target entry for good: the source side of a move. */
export const removeEntry = <T extends { id: string }>(target: EntryTarget<T>) =>
  onEntry(target, async (path, file, index) => {
    const entries = file.entries.toSpliced(index, 1);
    await save(
      target.dataDir,
      path,
      { ...file, entries },
      target.fs ?? NODE_FS,
    );
    return { ok: true as const };
  });

/**
 * Deletes the target entry: appends it to the catalog at the same path under
 * `.trash/`, then removes it, so a failure between the two loses nothing.
 */
export const trashEntry = <T extends { id: string }>(target: EntryTarget<T>) =>
  onEntry(target, async (path, file, index) => {
    const { dataDir, relPath, fs = NODE_FS } = target;
    const trashPath = join(dataDir, TRASH, relPath);
    await withFileLock(trashPath, async () => {
      const trash = (await readCatalog(trashPath, `${TRASH}/${relPath}`)) ?? {
        doc: {},
        entries: [],
      };
      const entries = [...trash.entries, file.entries[index]];
      await save(dataDir, trashPath, { ...trash, entries }, fs);
    });
    const entries = file.entries.toSpliced(index, 1);
    await save(dataDir, path, { ...file, entries }, fs);
    return { ok: true as const };
  });

const ids = (file: Catalog | undefined) =>
  new Set(file?.entries.map(rawId).filter((id) => id !== undefined));

/** The ids of the entries of a catalog. */
export const liveIds = async (dataDir: string, relPath: string) =>
  ids(await readCatalog(dataPath(dataDir, relPath), relPath));

/** The ids of the deleted entries of a catalog, which stay taken. */
export async function trashedIds(dataDir: string, relPath: string) {
  dataPath(dataDir, relPath);
  const path = join(dataDir, TRASH, relPath);
  return ids(await readCatalog(path, `${TRASH}/${relPath}`));
}

/**
 * `entries` as they are written: one that reads the same as a stored entry is
 * written as stored, keeping what `schema` leaves out. Each stored entry is
 * used once.
 */
function keepStored(
  stored: readonly { raw: unknown; read: unknown }[],
  entries: readonly unknown[],
) {
  const unused = [...stored];
  return entries.map((entry) => {
    const at = unused.findIndex(({ read }) => isDeepStrictEqual(read, entry));
    const [kept] = at < 0 ? [] : unused.splice(at, 1);
    return kept ? kept.raw : entry;
  });
}

/**
 * Replaces the whole list of a catalog (a track list), keeping its other keys
 * and its untouched entries as they are, if the file still has the ETag
 * `expected` (`null`: no file yet). A list with an entry that fails `schema` is
 * refused: no reader shows that entry, so replacing the list would erase it.
 */
export async function replaceEntries(
  dataDir: string,
  relPath: string,
  values: readonly unknown[],
  schema: EntrySchema<unknown>,
  expected: string | null,
  fs: WriterFs = NODE_FS,
): Promise<Written | StaleWrite | { ok: false; code: "invalidEntries" }> {
  const path = dataPath(dataDir, relPath);
  const entries = values.map((value) => toStore(schema, value));
  return withFileLock(path, async () =>
    ifCurrent(await currentFileEtag(path), expected, async () => {
      const file = await readCatalog(path, relPath);
      const stored = [];
      for (const raw of file?.entries ?? []) {
        const read = schema.safeParse(raw);
        if (!read.success)
          return { ok: false as const, code: "invalidEntries" as const };
        stored.push({ raw, read: read.data });
      }
      const data = canonicalJson({
        ...file?.doc,
        entries: keepStored(stored, entries),
      });
      await writeAtomic(dataDir, path, data, fs);
      return { ok: true as const, etag: fileEtag(data) };
    }),
  );
}
