import type { Dirent } from "node:fs";
import { lstat, readdir } from "node:fs/promises";
import { join } from "node:path";
import {
  illustrationFileSchema,
  musicFileSchema,
  npcFileSchema,
  ruleFileSchema,
  skillFileSchema,
  talentFileSchema,
  type ValidationWarning,
} from "@dm-display/shared";
import type { EntrySchema } from "./catalog-file.ts";
import { cmp, isJsonFile, isVisibleFile } from "./dir-entries.ts";
import { errCode } from "./errors.ts";
import { parseJson } from "./json-file.ts";
import {
  COMMON,
  ILLUSTRATIONS_FILE,
  listWorlds,
  MUSIC_FILE,
  npcsDir,
  RULES_DIR,
  scopeOf,
  scopePath,
  SKILLS_FILE,
  TALENTS_FILE,
} from "./layout.ts";
import { isRuleFileName } from "./rules-files.ts";
import { fileWarning, schemaWarnings, warning } from "./warnings.ts";
import {
  canonicalJson,
  dataPath,
  NODE_FS,
  readBytes,
  withFileLock,
  writeAtomic,
} from "./writer.ts";

export type FormatReport = {
  /** The files written, relative to DATA_DIR. */
  written: string[];
  warnings: ValidationWarning[];
};

type DataFile = { path: string; schema: EntrySchema<unknown> };

// Rewriting bytes that are not UTF-8 would lose them for good, so they are
// refused; a BOM is kept, to fail as JSON as it does when the app reads it.
const utf8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });

/**
 * The parsed content of a data file that passes its schema, with its text.
 * `undefined` when there is no file, or when it was reported and must be left.
 */
async function readValid(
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
async function write(
  dataDir: string,
  path: string,
  value: unknown,
  current: string | undefined,
  report: FormatReport,
) {
  const data = canonicalJson(value);
  if (data === current) return;
  await writeAtomic(dataPath(dataDir, path), data, NODE_FS);
  report.written.push(path);
}

/** Every key and entry is kept: only the layout of the file changes. */
const formatFile = (dataDir: string, file: DataFile, report: FormatReport) =>
  withFileLock(dataPath(dataDir, file.path), async () => {
    const read = await readValid(dataDir, file, report);
    if (read) await write(dataDir, file.path, read.raw, read.text, report);
  });

/** The names of the files of a folder that `keep` accepts, in name order. */
async function fileNames(
  dataDir: string,
  relDir: string,
  keep: (entry: Dirent) => boolean,
  report: FormatReport,
) {
  try {
    const dir = join(dataDir, relDir);
    if (!(await lstat(dir)).isDirectory()) {
      report.warnings.push(warning(relDir, "notADirectory", {}));
      return [];
    }
    const entries = await readdir(dir, { withFileTypes: true });
    return entries
      .filter(keep)
      .map((e) => e.name)
      .sort(cmp);
  } catch (err) {
    if (errCode(err) !== "ENOENT")
      report.warnings.push(fileWarning(relDir, err));
    return [];
  }
}

/** The catalogs every scope (Common and each World) may hold. */
const scopeCatalogs = (world: string | null): DataFile[] => [
  {
    path: scopePath(scopeOf(world), ILLUSTRATIONS_FILE),
    schema: illustrationFileSchema,
  },
  { path: scopePath(scopeOf(world), MUSIC_FILE), schema: musicFileSchema },
];

/** The JSON data files of DATA_DIR, each with its schema. */
async function dataFiles(
  dataDir: string,
  report: FormatReport,
): Promise<DataFile[]> {
  const rules = await fileNames(
    dataDir,
    RULES_DIR,
    (e) => isVisibleFile(e) && isRuleFileName(e.name),
    report,
  );
  const files: DataFile[] = [
    { path: TALENTS_FILE, schema: talentFileSchema },
    { path: SKILLS_FILE, schema: skillFileSchema },
    ...rules.map((name) => ({
      path: `${RULES_DIR}/${name}`,
      schema: ruleFileSchema,
    })),
    ...scopeCatalogs(null),
  ];
  const worlds = await listWorlds(dataDir);
  report.warnings.push(...worlds.warnings);
  for (const world of worlds.names) {
    const dir = npcsDir(world);
    const npcs = await fileNames(dataDir, dir, isJsonFile, report);
    files.push(
      ...scopeCatalogs(world),
      ...npcs.map((name) => ({
        path: `${dir}/${name}`,
        schema: npcFileSchema,
      })),
    );
  }
  return files;
}

/**
 * Rewrites every JSON data file of `dataDir` in canonical form. A file that
 * cannot be read or fails its schema is reported and left as it is.
 */
export async function formatDataDir(dataDir: string): Promise<FormatReport> {
  const report: FormatReport = { written: [], warnings: [] };
  // A bad `common/` would otherwise be reported once per file in it.
  await fileNames(dataDir, COMMON, () => false, report);
  if (report.warnings.length) return report;
  for (const file of await dataFiles(dataDir, report))
    await formatFile(dataDir, file, report);
  return report;
}
