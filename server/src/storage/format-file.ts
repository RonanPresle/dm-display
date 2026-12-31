import type { Dirent } from "node:fs";
import { lstat, readdir } from "node:fs/promises";
import { join } from "node:path";
import type { ValidationWarning } from "@dm-display/shared";
import type { EntrySchema } from "./catalog-file.ts";
import { errCode } from "./errors.ts";
import { parseJson } from "./json-file.ts";
import { fileWarning, schemaWarnings, warning } from "./warnings.ts";
import {
  canonicalJson,
  dataPath,
  NODE_FS,
  readBytes,
  writeAtomic,
} from "./writer.ts";

export type FormatReport = {
  /** The files written, relative to DATA_DIR. */
  written: string[];
  warnings: ValidationWarning[];
};

export type DataFile = { path: string; schema: EntrySchema<unknown> };

// Rewriting bytes that are not UTF-8 would lose them for good, so they are
// refused; a BOM is kept, to fail as JSON as it does when the app reads it.
const utf8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });

/**
 * The parsed content of a data file that passes its schema, with its text.
 * `undefined` when there is no file, or when it was reported and must be left.
 */
export async function readValid(
  dataDir: string,
  { path, schema }: DataFile,
  report: FormatReport,
) {
  try {
    const file = dataPath(dataDir, path);
    if (!(await lstat(file)).isFile()) {
      report.warnings.push(warning(path, "notAFile", {}));
      return undefined;
    }
    const text = utf8.decode(await readBytes(file));
    const raw = parseJson(text);
    const parsed = schema.safeParse(raw);
    if (parsed.success) return { raw, text };
    report.warnings.push(
      ...(Array.isArray(raw)
        ? [warning(path, "catalogFileIsArray", {})]
        : schemaWarnings(path, parsed.error, [])),
    );
  } catch (err) {
    if (errCode(err) !== "ENOENT") report.warnings.push(fileWarning(path, err));
  }
  return undefined;
}

/** Writes `value` in canonical form, unless the file already holds it so. */
export async function write(
  dataDir: string,
  path: string,
  value: unknown,
  current: string | undefined,
  report: FormatReport,
) {
  const data = canonicalJson(value);
  if (data === current) return;
  await writeAtomic(dataDir, dataPath(dataDir, path), data, NODE_FS);
  report.written.push(path);
}

/** The visible entries of the folder `relDir`; `[]` when there is none. */
export async function entriesOf(
  dataDir: string,
  relDir: string,
  report: FormatReport,
): Promise<Dirent[]> {
  try {
    const dir = join(dataDir, relDir);
    if (!(await lstat(dir)).isDirectory()) {
      report.warnings.push(warning(relDir, "notADirectory", {}));
      return [];
    }
    const entries = await readdir(dir, { withFileTypes: true });
    return entries.filter((e) => !e.name.startsWith("."));
  } catch (err) {
    if (errCode(err) !== "ENOENT")
      report.warnings.push(fileWarning(relDir, err));
    return [];
  }
}
