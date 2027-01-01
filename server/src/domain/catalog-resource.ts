/**
 * The one resource of talents, Skills, states, qualities and Illustrations
 * (ADR 0007): what differs between them is its descriptor.
 */
import {
  illustrationEntrySchema,
  talentSchema,
  type FreeText,
  type IllustrationEntry,
  type RuleEntry,
  type SkillEntry,
  type Talent,
  type TalentRecord,
  type ValidationWarning,
} from "@dm-display/shared";
import type { EntrySchema } from "../storage/catalog-file.ts";
import { everyEntry } from "../storage/catalog-writer.ts";
import {
  hasImage,
  type Illustration,
} from "../storage/illustrations-scanner.ts";
import {
  illustrationsCatalog,
  listWorlds,
  scopeOf,
} from "../storage/layout.ts";
import type { Content } from "./content.ts";
import {
  RULE_CATALOGS,
  SKILL_CATALOG,
  TALENT_CATALOG,
} from "./custom-catalog.ts";
import {
  illustrationEntryWarnings,
  ruleEntryWarnings,
  skillEntryWarnings,
  talentEntryWarnings,
} from "./entry-warnings.ts";
import { notFound, type EntryResult } from "./result.ts";

/** An Illustration as the API gives it: its catalog entry, and its World. */
export type IllustrationEntity = IllustrationEntry & { world: string | null };

/**
 * `Item` is what `Content` holds, `Entity` what the API gives, `Stored` what
 * the data file does.
 */
export type CatalogResource<
  Item extends { id: string },
  Entity,
  Stored extends { id: string },
> = {
  /** The catalog's path under DATA_DIR; `world` is null for Common. */
  catalog: (dataDir: string, world: string | null) => Promise<string>;
  /** The World whose catalog `entry` goes in; null for Common. */
  worldOf: (entry: Omit<Entity, "id">) => string | null;
  /** Every catalog an id must be unique over: one per existing scope. */
  catalogs: (dataDir: string) => Promise<string[]>;
  /** The `shows` of a write on the catalog of `world`. */
  shows: (
    dataDir: string,
    world: string | null,
  ) => (entry: Stored) => Promise<boolean>;
  schema: EntrySchema<Stored>;
  officialIds: ReadonlySet<string>;
  /** The Free text a new entry's id is derived from. */
  slugText: (entry: Omit<Entity, "id">) => FreeText;
  /** The Free text fields, packed before the schema checks them. */
  freeText: readonly (keyof Item & string)[];
  /** The id of a new entry whose slug is empty. */
  typeName: string;
  read: (content: Content) => Promise<{
    items: Item[];
    etagOf: (item: Item) => string | undefined;
  }>;
  entity: (item: Item) => Entity;
  entryWarnings: (content: Content, item: Item) => Promise<ValidationWarning[]>;
};

/** What a resource with one catalog, in Common, takes from that catalog. */
const inCommon = <T>(custom: {
  file: (dataDir: string) => Promise<string>;
  schema: EntrySchema<T>;
  official: readonly { id: string }[];
}) => ({
  catalog: custom.file,
  worldOf: () => null,
  catalogs: async (dataDir: string) => [await custom.file(dataDir)],
  schema: custom.schema,
  officialIds: new Set(custom.official.map((o) => o.id)),
  shows: () => everyEntry,
});

export const TALENTS: CatalogResource<TalentRecord, Talent, Talent> = {
  ...inCommon(TALENT_CATALOG),
  slugText: (entry) => entry.name,
  freeText: ["name", "description"],
  typeName: "talent",
  read: (content) => content.talents(),
  // Drops what the read model adds: `isCustom`.
  entity: (record) => talentSchema.parse(record),
  entryWarnings: (content, item) => talentEntryWarnings(content, [item]),
};

export const SKILLS: CatalogResource<SkillEntry, SkillEntry, SkillEntry> = {
  ...inCommon(SKILL_CATALOG),
  slugText: (entry) => entry.name,
  freeText: ["name", "description"],
  typeName: "skill",
  read: (content) => content.skills(),
  entity: (skill) => skill,
  entryWarnings: (content, item) => skillEntryWarnings(content, [item]),
};

const ruleResource = (
  stem: "states" | "qualities",
  typeName: string,
): CatalogResource<RuleEntry, RuleEntry, RuleEntry> => ({
  ...inCommon(RULE_CATALOGS[stem]),
  slugText: (entry) => entry.name,
  freeText: ["name", "description"],
  typeName,
  read: async (content) => {
    const rules = await content.rules();
    return { items: rules[stem], etagOf: rules.etagOf };
  },
  entity: (rule) => rule,
  entryWarnings: (content, item) => ruleEntryWarnings(content, [item]),
});

export const STATES = ruleResource("states", "state");
export const QUALITIES = ruleResource("qualities", "quality");

export const ILLUSTRATIONS: CatalogResource<
  Illustration,
  IllustrationEntity,
  IllustrationEntry
> = {
  catalog: (_, world) => Promise.resolve(illustrationsCatalog(world)),
  worldOf: (entry) => entry.world,
  catalogs: async (dataDir) => {
    const { names } = await listWorlds(dataDir);
    return [null, ...names].map(illustrationsCatalog);
  },
  shows: (dataDir, world) => hasImage(dataDir, scopeOf(world)),
  schema: illustrationEntrySchema,
  officialIds: new Set(),
  slugText: (entry) => entry.title,
  freeText: ["title"],
  typeName: "illustration",
  // Those with no image come last, as the writer picks its entry.
  read: async (content) => {
    const { items, dropped, etagOf } = await content.illustrations();
    return { items: [...items, ...dropped.keys()], etagOf };
  },
  // Drops what the read model adds: `unresolvable`.
  entity: (i) => ({ ...illustrationEntrySchema.parse(i), world: i.world }),
  entryWarnings: illustrationEntryWarnings,
};

/**
 * The first of `items` with `id` in the catalog of `world`, or in any when
 * `world` is undefined.
 */
export const findEntry = <
  Item extends { id: string },
  Entity,
  Stored extends { id: string },
>(
  resource: CatalogResource<Item, Entity, Stored>,
  items: readonly Item[],
  id: string,
  world: string | null | undefined,
) =>
  items.find(
    (i) =>
      i.id === id &&
      (world === undefined || resource.worldOf(resource.entity(i)) === world),
  );

/** The entry `id` of `resource`, as `findEntry` picks it. */
export async function getEntry<
  Item extends { id: string },
  Entity,
  Stored extends { id: string },
>(
  resource: CatalogResource<Item, Entity, Stored>,
  content: Content,
  id: string,
  world: string | null | undefined,
): Promise<EntryResult<Entity>> {
  const { items, etagOf } = await resource.read(content);
  const item = findEntry(resource, items, id, world);
  if (!item) return notFound;
  return {
    ok: true,
    entity: resource.entity(item),
    etag: etagOf(item),
    warnings: await resource.entryWarnings(content, item),
  };
}
