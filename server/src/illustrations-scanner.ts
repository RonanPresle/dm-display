import { realpath, stat } from "node:fs/promises";
import { join, sep } from "node:path";
import {
  illustrationEntrySchema,
  type IllustrationEntry,
  type ValidationWarning,
} from "@dm-display/shared";
import { readCatalogFile } from "./catalog-file.ts";
import {
  ILLUSTRATIONS_FILE,
  scopeDir,
  scopePath,
  scopeWorld,
  type Scope,
} from "./layout.ts";
import { warning } from "./warnings.ts";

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
  scope: Scope,
  file: string,
): Promise<{ found: boolean; escapes: boolean }> {
  const dir = join(dataDir, scopeDir(scope), "images");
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
  scope: Scope,
): Promise<{ entries: Candidate[]; warnings: ValidationWarning[] }> {
  const catalog = scopePath(scope, ILLUSTRATIONS_FILE);
  const world = scopeWorld(scope);
  const file = await readCatalogFile(dataDir, catalog, illustrationEntrySchema);
  const entries: Candidate[] = [];
  const warnings: ValidationWarning[] = [...file.warnings];
  for (const { value, index } of file.entries) {
    const image = await imageExists(dataDir, scope, value.file);
    const field = `entries.${index}.file`;
    if (image.escapes)
      warnings.push(warning(catalog, "unsafeIllustrationFile", { field }));
    else if (!image.found)
      warnings.push(
        warning(catalog, "illustrationFileMissing", {
          field,
          file: value.file,
        }),
      );
    else entries.push({ ...value, world, unresolvable: false, catalog, index });
  }
  return { entries, warnings };
}

/**
 * Every Illustration of `scopes`, in their order. A scope with no catalog has
 * none and no warning.
 * Ids are unique across all scopes: an id used twice keeps both entries,
 * flags them `unresolvable` and warns on each.
 */
export async function readIllustrations(
  dataDir: string,
  scopes: readonly Scope[],
): Promise<IllustrationsResult> {
  const catalogs = await Promise.all(
    scopes.map((scope) => readCatalog(dataDir, scope)),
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
    warnings: [...catalogs.flatMap((c) => c.warnings), ...duplicates],
  };
}

/** The URL of an Illustration's image: the World route, or Common's. */
export function illustrationUrl(world: string | null, file: string): string {
  const path = file.split("/").map(encodeURIComponent).join("/");
  const base =
    world === null ? "/api/common" : `/api/worlds/${encodeURIComponent(world)}`;
  return `${base}/images/${path}`;
}
