import type { Dirent } from "node:fs";
import {
  illustrationFileSchema,
  musicFileSchema,
  npcFileSchema,
  ruleFileSchema,
  skillFileSchema,
  talentFileSchema,
} from "@dm-display/shared";
import { cmp, isJsonFile, isVisibleFile } from "./dir-entries.ts";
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
import { mergeTalentFolder } from "./talent-folder.ts";
import {
  entriesOf,
  readValid,
  write,
  type DataFile,
  type FormatReport,
} from "./format-file.ts";
import { dataPath, withFileLock } from "./writer.ts";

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
  const entries = await entriesOf(dataDir, relDir, report);
  return entries
    .filter(keep)
    .map((e) => e.name)
    .sort(cmp);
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
 * Merges a leftover `common/talents/` into the talent catalog, then rewrites
 * every JSON data file of `dataDir` in canonical form. A file that
 * cannot be read or fails its schema is reported and left as it is.
 */
export async function formatDataDir(dataDir: string): Promise<FormatReport> {
  const report: FormatReport = { written: [], warnings: [] };
  // A bad `common/` would otherwise be reported once per file in it.
  await fileNames(dataDir, COMMON, () => false, report);
  if (report.warnings.length) return report;
  await mergeTalentFolder(dataDir, report);
  for (const file of await dataFiles(dataDir, report))
    await formatFile(dataDir, file, report);
  return report;
}
