import { lstat, mkdir, rename, rmdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { talentFileSchema, talentSchema } from "@dm-display/shared";
import { cmp, isJsonFile } from "./dir-entries.ts";
import { errCode } from "./errors.ts";
import {
  entriesOf,
  readValid,
  write,
  type FormatReport,
} from "./format-file.ts";
import { COMMON, TALENTS_FILE } from "./layout.ts";
import { warning } from "./warnings.ts";
import { dataPath, TRASH, withFileLock } from "./writer.ts";

/** The one-file-per-batch layout `common/talents.json` replaced (#520). */
const FOLDER = `${COMMON}/talents`;

const sorted = async (
  dataDir: string,
  relDir: string,
  report: FormatReport,
) =>
  (await entriesOf(dataDir, relDir, report)).sort((a, b) =>
    cmp(a.name, b.name),
  );

/** Reports the JSON files below `relDir`, which the old reader ignored. */
async function reportIgnored(
  dataDir: string,
  relDir: string,
  report: FormatReport,
) {
  for (const e of await sorted(dataDir, relDir, report)) {
    const path = `${relDir}/${e.name}`;
    if (e.isDirectory()) await reportIgnored(dataDir, path, report);
    else if (isJsonFile(e))
      report.warnings.push(warning(path, "talentSubfolderIgnored", {}));
  }
}

/** The JSON files of the folder itself; those of subfolders are reported. */
async function talentFiles(
  dataDir: string,
  report: FormatReport,
): Promise<string[]> {
  const files: string[] = [];
  for (const e of await sorted(dataDir, FOLDER, report)) {
    const path = `${FOLDER}/${e.name}`;
    if (e.isDirectory()) await reportIgnored(dataDir, path, report);
    else if (isJsonFile(e)) files.push(path);
  }
  return files;
}

type Catalog = { doc: object; entries: unknown[]; text?: string };

/** The entries of a file as stored, unknown keys kept. */
const rawEntries = (raw: unknown): unknown[] => Object(raw).entries;

/** The catalog as stored, empty when missing, `undefined` when unusable. */
async function readCatalog(dataDir: string): Promise<Catalog | undefined> {
  // Its own warnings are left to the formatting of the file.
  const own: FormatReport = { written: [], warnings: [] };
  const file = { path: TALENTS_FILE, schema: talentFileSchema };
  const read = await readValid(dataDir, file, own);
  if (own.warnings.length) return undefined;
  if (!read) return { doc: {}, entries: [] };
  const { raw, text } = read;
  return { doc: Object(raw), entries: rawEntries(raw), text };
}

const idOf = (entry: unknown) => talentSchema.parse(entry).id;

/**
 * Adds the entries of one file to `byId`, all or none: an id already there
 * with another content keeps the whole file out, with a warning.
 */
function addEntries(
  byId: Map<string, unknown>,
  path: string,
  entries: unknown[],
  report: FormatReport,
): boolean {
  const added = new Map(byId);
  for (const [index, entry] of entries.entries()) {
    const id = idOf(entry);
    const taken = added.get(id);
    if (taken === undefined) added.set(id, entry);
    else if (JSON.stringify(taken) !== JSON.stringify(entry)) {
      const field = `entries.${index}.id`;
      report.warnings.push(warning(path, "duplicateTalentId", { field, id }));
      return false;
    }
  }
  for (const [id, entry] of added) byId.set(id, entry);
  return true;
}

const exists = (path: string) =>
  lstat(path).then(
    () => true,
    () => false,
  );

/** Moves a merged file under `.trash/`, never over a file already there. */
async function trash(dataDir: string, path: string) {
  const stem = join(dataDir, TRASH, path.slice(0, -".json".length));
  let target = `${stem}.json`;
  for (let n = 2; await exists(target); n++) target = `${stem}-${n}.json`;
  await mkdir(dirname(target), { recursive: true });
  await rename(dataPath(dataDir, path), target);
}

/** Removes a folder the merge emptied; one that still holds a file stays. */
const removeIfEmpty = (path: string) =>
  rmdir(path).catch((err: unknown) => {
    if (!["ENOTEMPTY", "ENOENT", "ENOTDIR"].includes(errCode(err) ?? ""))
      throw err;
  });

/** Appends the files' new entries to the catalog; the files it now holds. */
async function mergeInto(
  dataDir: string,
  files: string[],
  report: FormatReport,
): Promise<string[]> {
  const catalog = await readCatalog(dataDir);
  if (!catalog) return [];
  const byId = new Map(catalog.entries.map((e) => [idOf(e), e]));
  const before = byId.size;
  const merged: string[] = [];
  for (const path of files) {
    const file = { path, schema: talentFileSchema };
    const read = await readValid(dataDir, file, report);
    if (read && addEntries(byId, path, rawEntries(read.raw), report))
      merged.push(path);
  }
  if (byId.size > before) {
    const added = [...byId.values()].slice(before);
    const doc = { ...catalog.doc, entries: [...catalog.entries, ...added] };
    await write(dataDir, TALENTS_FILE, doc, catalog.text, report);
  }
  return merged;
}

async function merge(dataDir: string, report: FormatReport) {
  const files = await talentFiles(dataDir, report);
  const merged = files.length ? await mergeInto(dataDir, files, report) : [];
  // Only once the catalog holds them: a run cut short can be run again.
  for (const path of merged) await trash(dataDir, path);
  await removeIfEmpty(join(dataDir, FOLDER));
}

/**
 * Moves the Custom talents of a leftover `common/talents/*.json` into
 * `common/talents.json`; each merged file goes to `.trash/`. Subfolders are
 * left as they are.
 */
export const mergeTalentFolder = (dataDir: string, report: FormatReport) =>
  withFileLock(dataPath(dataDir, TALENTS_FILE), () => merge(dataDir, report));
