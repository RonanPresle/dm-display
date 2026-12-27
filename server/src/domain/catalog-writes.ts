/** The writes of the one catalog resource (ADR 0007). */
import { englishText, freeTextSchema, frenchText } from "@dm-display/shared";
import {
  appendEntry,
  everyEntry,
  replaceEntry,
  trashedIds,
  trashEntry,
  type EntryTarget,
} from "../storage/catalog-writer.ts";
import { withFileLock } from "../storage/writer.ts";
import { getEntry, type CatalogResource } from "./catalog-resource.ts";
import { openContent } from "./content.ts";
import type { Saved, WriteFailure } from "./result.ts";
import { slug } from "./slug.ts";

const officialReadOnly = { ok: false, code: "officialReadOnly" } as const;

/** Held while an id is chosen or freed, so a deleted one is never reused. */
const withIds = <T>(catalog: string, task: () => Promise<T>) =>
  withFileLock(`ids:${catalog}`, task);

/** What the id of a new entry comes from: its French name, else English. */
function baseId<Item extends { id: string }, E extends { id: string }>(
  resource: CatalogResource<Item, E>,
  value: object,
): string {
  const field: unknown = Reflect.get(value, resource.slugField);
  const text = freeTextSchema.parse(field);
  return slug(frenchText(text) ?? englishText(text) ?? "", resource.typeName);
}

/** The entry as the data now gives it, read after the write. */
async function saved<Item extends { id: string }, E extends { id: string }>(
  resource: CatalogResource<Item, E>,
  dataDir: string,
  id: string,
  etag: string,
): Promise<Saved<E>> {
  const got = await getEntry(resource, openContent(dataDir), id);
  if (!got.ok) throw new Error(`Saved entry ${id} cannot be read back`);
  return { ...got, etag };
}

/** Adds `value` under a new id: the slug, then `-2`, `-3`… on a clash. */
export async function createEntry<
  Item extends { id: string },
  E extends { id: string },
>(
  resource: CatalogResource<Item, E>,
  dataDir: string,
  value: Omit<E, "id">,
): Promise<Saved<E>> {
  const catalog = resource.catalog(null);
  const base = baseId(resource, value);
  return withIds(catalog, async () => {
    const deleted = await trashedIds(dataDir, catalog);
    for (let n = 1; ; n++) {
      const id = n === 1 ? base : `${base}-${n}`;
      if (resource.officialIds.has(id) || deleted.has(id)) continue;
      const entry = { ...value, id };
      const made = await appendEntry(dataDir, catalog, entry, resource.schema);
      if (made.ok) return saved(resource, dataDir, id, made.etag);
    }
  });
}

const target = <Item extends { id: string }, E extends { id: string }>(
  resource: CatalogResource<Item, E>,
  dataDir: string,
  id: string,
  expected: string,
): EntryTarget<{ id: string }> => ({
  dataDir,
  relPath: resource.catalog(null),
  id,
  schema: resource.schema,
  shows: everyEntry,
  expected,
});

/** Replaces the entry that has `value`'s id, if its ETag is `expected`. */
export async function replaceEntryOf<
  Item extends { id: string },
  E extends { id: string },
>(
  resource: CatalogResource<Item, E>,
  dataDir: string,
  value: E,
  expected: string,
): Promise<Saved<E> | WriteFailure> {
  const { id } = value;
  if (resource.officialIds.has(id)) return officialReadOnly;
  const written = await replaceEntry(
    target(resource, dataDir, id, expected),
    value,
  );
  return written.ok ? saved(resource, dataDir, id, written.etag) : written;
}

/** Moves the entry to `.trash/`, if its ETag is `expected`. */
export async function deleteEntry<
  Item extends { id: string },
  E extends { id: string },
>(
  resource: CatalogResource<Item, E>,
  dataDir: string,
  id: string,
  expected: string,
): Promise<{ ok: true } | WriteFailure> {
  if (resource.officialIds.has(id)) return officialReadOnly;
  return withIds(resource.catalog(null), () =>
    trashEntry(target(resource, dataDir, id, expected)),
  );
}
