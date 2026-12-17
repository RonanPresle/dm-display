import { lstat, realpath, stat } from "node:fs/promises";
import { join, sep } from "node:path";
import {
  illustrationEntrySchema,
  type ApiIllustrationsResponse,
  illustrationFileShellSchema,
  type IllustrationEntry,
  type ValidationWarning,
} from "@dm-display/shared";
import { errCode } from "./errors.ts";
import { readJsonFile } from "./json-file.ts";
import {
  COMMON,
  illustrationsCatalog,
  listWorlds,
  openDataDir,
  worldScope,
  type ScanResult,
} from "./layout.ts";
import { fileWarning, schemaWarnings, warning } from "./warnings.ts";

/**
 * An Illustration of a catalog. `world` is null for Common. `unresolvable`
 * marks a duplicate id: both entries stay listed, but no Scenario reference
 * can name either (#263).
 */
export type Illustration = IllustrationEntry & {
  world: string | null;
  unresolvable: boolean;
};

export type IllustrationsResult = {
  illustrations: Illustration[];
  warnings: ValidationWarning[];
};

type Candidate = Illustration & { catalog: string; index: number };

/** True when `file` is a regular file inside the scope's `images/` folder. */
async function imageExists(
  dataDir: string,
  scope: string,
  file: string,
): Promise<{ found: boolean; escapes: boolean }> {
  const dir = join(dataDir, scope, "images");
  try {
    const target = await realpath(join(dir, file));
    const root = `${await realpath(dir)}${sep}`;
    if (!target.startsWith(root)) return { found: false, escapes: true };
    return { found: (await stat(target)).isFile(), escapes: false };
  } catch {
    return { found: false, escapes: false };
  }
}

/** The entries of one catalog that are valid and whose image exists. */
async function readCatalog(
  dataDir: string,
  scope: string,
  world: string | null,
): Promise<{ entries: Candidate[]; warnings: ValidationWarning[] }> {
  const catalog = illustrationsCatalog(world);
  const none = (...warnings: ValidationWarning[]) => ({
    entries: [],
    warnings,
  });
  let raw: unknown;
  try {
    const path = join(dataDir, catalog);
    if (!(await lstat(path)).isFile())
      return none(warning(catalog, "notAFile", {}));
    raw = await readJsonFile(path);
  } catch (err) {
    return errCode(err) === "ENOENT" ? none() : none(fileWarning(catalog, err));
  }
  const file = illustrationFileShellSchema.safeParse(raw);
  if (!file.success) return none(...schemaWarnings(catalog, file.error, []));
  const entries: Candidate[] = [];
  const warnings: ValidationWarning[] = [];
  for (const [index, item] of file.data.entries.entries()) {
    const p = illustrationEntrySchema.safeParse(item);
    if (!p.success) {
      warnings.push(...schemaWarnings(catalog, p.error, ["entries", index]));
      continue;
    }
    const image = await imageExists(dataDir, scope, p.data.file);
    const field = `entries.${index}.file`;
    if (image.escapes)
      warnings.push(warning(catalog, "unsafeIllustrationFile", { field }));
    else if (!image.found)
      warnings.push(
        warning(catalog, "illustrationFileMissing", {
          field,
          file: p.data.file,
        }),
      );
    else
      entries.push({ ...p.data, world, unresolvable: false, catalog, index });
  }
  return { entries, warnings };
}

/**
 * Every Illustration of DATA_DIR: Common first, then each World. A scope with
 * no catalog has none and no warning. Ids are unique across all scopes: an id
 * used twice keeps both entries, flags them `unresolvable` and warns on each.
 */
export async function readIllustrations(
  dataDir: string,
): Promise<IllustrationsResult> {
  const worlds = await listWorlds(dataDir);
  const scopes: [string, string | null][] = [
    [COMMON, null],
    ...worlds.names.map((w): [string, string] => [worldScope(w), w]),
  ];
  const catalogs = await Promise.all(
    scopes.map(([scope, world]) => readCatalog(dataDir, scope, world)),
  );
  const entries = catalogs.flatMap((c) => c.entries);
  const uses = new Map<string, number>();
  for (const e of entries) uses.set(e.id, (uses.get(e.id) ?? 0) + 1);
  const isTwin = (e: Candidate) => (uses.get(e.id) ?? 0) > 1;
  const duplicates = entries.filter(isTwin).map((e) =>
    warning(e.catalog, "duplicateIllustrationId", {
      field: `entries.${e.index}.id`,
      id: e.id,
    }),
  );
  return {
    illustrations: entries.map((e) => ({
      id: e.id,
      file: e.file,
      title: e.title,
      category: e.category,
      world: e.world,
      unresolvable: isTwin(e),
    })),
    warnings: [
      ...worlds.warnings,
      ...catalogs.flatMap((c) => c.warnings),
      ...duplicates,
    ],
  };
}

/** The URL of an Illustration's image: the World route, or Common's. */
export function illustrationUrl(world: string | null, file: string): string {
  const path = file.split("/").map(encodeURIComponent).join("/");
  const base =
    world === null ? "/api/common" : `/api/worlds/${encodeURIComponent(world)}`;
  return `${base}/images/${path}`;
}

/**
 * `GET /api/illustrations`: every Illustration, flat across scopes, with a
 * server-built `url` instead of `file` and no `unresolvable` flag.
 */
export async function scanIllustrations(
  dataDir: string | undefined,
): Promise<ScanResult<ApiIllustrationsResponse>> {
  const open = await openDataDir(dataDir);
  if (!open.ok) return open;
  const { illustrations, warnings } = await readIllustrations(open.data);
  return {
    ok: true,
    data: {
      illustrations: illustrations.map((i) => ({
        id: i.id,
        world: i.world,
        url: illustrationUrl(i.world, i.file),
        title: i.title,
        category: i.category,
      })),
      warnings,
    },
  };
}
