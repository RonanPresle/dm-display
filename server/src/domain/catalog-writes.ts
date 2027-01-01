/** The writes of the one catalog resource (ADR 0007). */
import { englishText, frenchText, slug } from "@dm-display/shared";
import {
  appendEntry,
  checkEntry,
  liveIds,
  removeEntry,
  replaceEntry,
  trashedIds,
  trashEntry,
  type EntryTarget,
} from "../storage/catalog-writer.ts";
import { withFileLock } from "../storage/writer.ts";
import {
  findEntry,
  getEntry,
  ILLUSTRATIONS,
  type CatalogResource,
  type IllustrationEntity,
} from "./catalog-resource.ts";
import { openContent } from "./content.ts";
import { notFound, type Saved, type WriteFailure } from "./result.ts";

const officialReadOnly = { ok: false, code: "officialReadOnly" } as const;

/**
 * Held by every write of a resource, so that a deleted id is never reused and
 * no write of the API comes between the two halves of a move.
 */
const withIds = <
  Item extends { id: string },
  E extends { id: string },
  S extends { id: string },
  T,
>(
  resource: CatalogResource<Item, E, S>,
  task: () => Promise<T>,
) => withFileLock(`ids:${resource.typeName}`, task);

/** What the id of a new entry comes from: its French name, else English. */
function baseId<
  Item extends { id: string },
  E extends { id: string },
  S extends { id: string },
>(resource: CatalogResource<Item, E, S>, value: Omit<E, "id">): string {
  const text = resource.slugText(value);
  return slug(frenchText(text) ?? englishText(text) ?? "", resource.typeName);
}

/** The entry as the data now gives it, read after the write. */
async function saved<
  Item extends { id: string },
  E extends { id: string },
  S extends { id: string },
>(
  resource: CatalogResource<Item, E, S>,
  dataDir: string,
  id: string,
  etag: string,
  world: string | null,
): Promise<Saved<E>> {
  const got = await getEntry(resource, openContent(dataDir), id, world);
  if (!got.ok) throw new Error(`Saved entry ${id} cannot be read back`);
  return { ...got, etag };
}

/** Adds `value` under a new id: the slug, then `-2`, `-3`… on a clash. */
export async function createEntry<
  Item extends { id: string },
  E extends { id: string },
  S extends { id: string },
>(
  resource: CatalogResource<Item, E, S>,
  dataDir: string,
  value: Omit<E, "id">,
): Promise<Saved<E>> {
  const world = resource.worldOf(value);
  const base = baseId(resource, value);
  return withIds(resource, async () => {
    const catalog = await resource.catalog(dataDir, world);
    const catalogs = await resource.catalogs(dataDir);
    const sets = await Promise.all(
      catalogs.flatMap((c) => [liveIds(dataDir, c), trashedIds(dataDir, c)]),
    );
    const taken = new Set(sets.flatMap((set) => [...set]));
    for (let n = 1; ; n++) {
      const id = n === 1 ? base : `${base}-${n}`;
      if (resource.officialIds.has(id) || taken.has(id)) continue;
      const entry = { ...value, id };
      const made = await appendEntry(dataDir, catalog, entry, resource.schema);
      if (made.ok) return saved(resource, dataDir, id, made.etag, world);
    }
  });
}

/** `createEntry` for an Illustration, whose World must exist. */
export async function createIllustration(
  dataDir: string,
  value: Omit<IllustrationEntity, "id">,
): Promise<Saved<IllustrationEntity> | WriteFailure> {
  const catalogs = await ILLUSTRATIONS.catalogs(dataDir);
  const catalog = await ILLUSTRATIONS.catalog(dataDir, value.world);
  if (!catalogs.includes(catalog)) return notFound;
  return createEntry(ILLUSTRATIONS, dataDir, value);
}

/** The World of the entry `id`, `undefined` when there is no such entry. */
async function worldOfEntry<
  Item extends { id: string },
  E extends { id: string },
  S extends { id: string },
>(
  resource: CatalogResource<Item, E, S>,
  dataDir: string,
  id: string,
  current: string | null | undefined,
) {
  const { items } = await resource.read(openContent(dataDir));
  const item = findEntry(resource, items, id, current);
  return item && resource.worldOf(resource.entity(item));
}

const target = async <
  Item extends { id: string },
  E extends { id: string },
  S extends { id: string },
>(
  resource: CatalogResource<Item, E, S>,
  dataDir: string,
  { id, world }: { id: string; world: string | null },
  expected: string,
): Promise<EntryTarget<S>> => ({
  dataDir,
  relPath: await resource.catalog(dataDir, world),
  id,
  schema: resource.schema,
  shows: resource.shows(dataDir, world),
  expected,
});

/**
 * Moves the entry to `value`'s World: added there first, then removed from
 * `source`, so that a failure between the two loses nothing.
 */
async function moveEntry<
  Item extends { id: string },
  E extends { id: string },
  S extends { id: string },
>(
  resource: CatalogResource<Item, E, S>,
  dataDir: string,
  value: E,
  source: EntryTarget<S>,
): Promise<Saved<E> | WriteFailure> {
  const world = resource.worldOf(value);
  const catalog = await resource.catalog(dataDir, world);
  if (!(await resource.catalogs(dataDir)).includes(catalog)) return notFound;
  const current = await checkEntry(source);
  if (!current.ok) return current;
  const made = await appendEntry(dataDir, catalog, value, resource.schema);
  if (!made.ok) return made;
  const removed = await removeEntry(source);
  if (!removed.ok) return removed;
  return saved(resource, dataDir, value.id, made.etag, world);
}

/**
 * Replaces the entry that has `value`'s id in the scope `current` (any when
 * undefined), if its ETag is `expected`; another World in `value` moves it.
 */
export async function replaceEntryOf<
  Item extends { id: string },
  E extends { id: string },
  S extends { id: string },
>(
  resource: CatalogResource<Item, E, S>,
  dataDir: string,
  value: E,
  expected: string,
  current: string | null | undefined,
): Promise<Saved<E> | WriteFailure> {
  const { id } = value;
  if (resource.officialIds.has(id)) return officialReadOnly;
  return withIds(resource, async () => {
    const world = await worldOfEntry(resource, dataDir, id, current);
    if (world === undefined) return notFound;
    const source = await target(resource, dataDir, { id, world }, expected);
    if (resource.worldOf(value) !== world)
      return moveEntry(resource, dataDir, value, source);
    const written = await replaceEntry(source, value);
    return written.ok
      ? saved(resource, dataDir, id, written.etag, world)
      : written;
  });
}

/** Moves the entry to `.trash/`, if its ETag is `expected`. */
export async function deleteEntry<
  Item extends { id: string },
  E extends { id: string },
  S extends { id: string },
>(
  resource: CatalogResource<Item, E, S>,
  dataDir: string,
  id: string,
  expected: string,
  current: string | null | undefined,
): Promise<{ ok: true } | WriteFailure> {
  if (resource.officialIds.has(id)) return officialReadOnly;
  return withIds(resource, async () => {
    const world = await worldOfEntry(resource, dataDir, id, current);
    if (world === undefined) return notFound;
    return trashEntry(await target(resource, dataDir, { id, world }, expected));
  });
}
