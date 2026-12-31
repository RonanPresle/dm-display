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
  /**
   * The entries left out of `illustrations` for want of a usable image, each
   * with its warning: a write may name one, so a single read must find it.
   */
  dropped: Map<Illustration, ValidationWarning>;
  /** The ETag of each Illustration's catalog entry, dropped ones included. */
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

type Dropped = { entry: Candidate; warning: ValidationWarning };

/** The valid entries of one catalog, apart by whether their image is usable. */
async function readCatalog(
  dataDir: string,
  scope: Scope,
): Promise<{
  entries: Candidate[];
  dropped: Dropped[];
  warnings: ValidationWarning[];
}> {
  const catalog = scopePath(scope, ILLUSTRATIONS_FILE);
  const world = scopeWorld(scope);
  const file = await readCatalogFile(dataDir, catalog, illustrationEntrySchema);
  const entries: Candidate[] = [];
  const dropped: Dropped[] = [];
  const warnings: ValidationWarning[] = [...file.warnings];
  for (const { value, index, etag } of file.entries) {
    const image = await imageExists(dataDir, scope, value.file);
    const field = `entries.${index}.file`;
    const found = { ...value, world, unresolvable: false };
    const entry = { ...found, catalog, index, etag };
    if (image.found) {
      entries.push(entry);
      continue;
    }
    const fault = image.escapes
      ? warning(catalog, "unsafeIllustrationFile", { field })
      : warning(catalog, "illustrationFileMissing", {
          field,
          file: value.file,
        });
    warnings.push(fault);
    dropped.push({ entry, warning: fault });
  }
  return { entries, dropped, warnings };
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
  const listed = (e: Candidate, unresolvable: boolean) => {
    const illustration = {
      id: e.id,
      file: e.file,
      title: e.title,
      category: e.category,
      world: e.world,
      unresolvable,
    };
    etags.set(illustration, e.etag);
    return illustration;
  };
  return {
    illustrations: entries.map((e) => listed(e, isTwin(e))),
    dropped: new Map(
      catalogs
        .flatMap((c) => c.dropped)
        .map((d) => [listed(d.entry, false), d.warning]),
    ),
    etags,
    warnings: [...catalogs.flatMap((c) => c.warnings), ...duplicates],
  };
}
