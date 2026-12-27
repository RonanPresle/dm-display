import {
  duplicateIds,
  illustrationEntrySchema,
  type IllustrationEntry,
  type ValidationWarning,
} from "@dm-display/shared";
import { readCatalogFile } from "./catalog-file.ts";
import {
  ILLUSTRATIONS_FILE,
  imageExists,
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
  /** The ETag of each Illustration's catalog entry. */
  etags: Map<Illustration, string>;
  warnings: ValidationWarning[];
};

type Candidate = Illustration & {
  catalog: string;
  index: number;
  etag: string;
};

/** Which entries of a scope's catalog the reader shows: those with an image. */
export const hasImage =
  (dataDir: string, scope: Scope) =>
  async ({ file }: { file: string }) =>
    (await imageExists(dataDir, scope, file)).found;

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
  for (const { value, index, etag } of file.entries) {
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
    else {
      const found = { ...value, world, unresolvable: false };
      entries.push({ ...found, catalog, index, etag });
    }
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
  const twice = duplicateIds(entries);
  const isTwin = (e: Candidate) => twice.has(e.id);
  const duplicates = entries.filter(isTwin).map((e) =>
    warning(e.catalog, "duplicateIllustrationId", {
      field: `entries.${e.index}.id`,
      id: e.id,
    }),
  );
  const etags = new Map<Illustration, string>();
  const illustrations = entries.map((e) => {
    const illustration = {
      id: e.id,
      file: e.file,
      title: e.title,
      category: e.category,
      world: e.world,
      unresolvable: isTwin(e),
    };
    etags.set(illustration, e.etag);
    return illustration;
  });
  return {
    illustrations,
    etags,
    warnings: [...catalogs.flatMap((c) => c.warnings), ...duplicates],
  };
}
