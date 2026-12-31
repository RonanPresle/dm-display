/**
 * The one resource of talents, Skills, states, qualities and Illustrations
 * (ADR 0007): what differs between them is its descriptor.
 */
import {
  illustrationEntrySchema,
  OFFICIAL_RULES,
  OFFICIAL_SKILLS,
  OFFICIAL_TALENTS,
  ruleEntrySchema,
  skillEntrySchema,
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
  RULES_DIR,
  SKILLS_FILE,
  TALENTS_FILE,
} from "../storage/layout.ts";
import type { Content } from "./content.ts";
import {
  illustrationEntryWarnings,
  ruleEntryWarnings,
  skillEntryWarnings,
  talentEntryWarnings,
} from "./entry-warnings.ts";
import { notFound, type EntryResult } from "./result.ts";

/** An Illustration as the API gives it: its catalog entry, and its World. */
export type IllustrationEntity = IllustrationEntry & { world: string | null };

/** `Item` is what `Content` holds, `Entity` what the data file does. */
export type CatalogResource<Item extends { id: string }, Entity> = {
  /** The catalog's path under DATA_DIR; `world` is null for Common. */
  catalog: (world: string | null) => string;
  /** The World whose catalog `entry` goes in; null for Common. */
  worldOf: (entry: Omit<Entity, "id">) => string | null;
  /** Every catalog an id must be unique over: one per existing scope. */
  catalogs: (dataDir: string) => Promise<string[]>;
  /** The `shows` of a write on the catalog of `world`. */
  shows: (
    dataDir: string,
    world: string | null,
  ) => (entry: { id: string }) => Promise<boolean>;
  schema: EntrySchema<{ id: string }>;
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

const ids = (official: readonly { id: string }[]) =>
  new Set(official.map((o) => o.id));

/** What a resource with one catalog, in Common, has no say in. */
const inCommon = (file: string) => ({
  catalog: () => file,
  worldOf: () => null,
  catalogs: () => Promise.resolve([file]),
  shows: () => everyEntry,
});

export const TALENTS: CatalogResource<TalentRecord, Talent> = {
  ...inCommon(TALENTS_FILE),
  schema: talentSchema,
  officialIds: ids(OFFICIAL_TALENTS),
  slugText: (entry) => entry.name,
  freeText: ["name", "description"],
  typeName: "talent",
  read: (content) => content.talents(),
  // Drops what the read model adds: `isCustom`.
  entity: (record) => talentSchema.parse(record),
  entryWarnings: talentEntryWarnings,
};

export const SKILLS: CatalogResource<SkillEntry, SkillEntry> = {
  ...inCommon(SKILLS_FILE),
  schema: skillEntrySchema,
  officialIds: ids(OFFICIAL_SKILLS),
  slugText: (entry) => entry.name,
  freeText: ["name", "description"],
  typeName: "skill",
  read: (content) => content.skills(),
  entity: (skill) => skill,
  entryWarnings: skillEntryWarnings,
};

const ruleResource = (
  stem: "states" | "qualities",
  typeName: string,
): CatalogResource<RuleEntry, RuleEntry> => ({
  ...inCommon(`${RULES_DIR}/${stem}.json`),
  schema: ruleEntrySchema,
  officialIds: ids(OFFICIAL_RULES[stem]),
  slugText: (entry) => entry.name,
  freeText: ["name", "description"],
  typeName,
  read: async (content) => {
    const rules = await content.rules();
    return { items: rules[stem], etagOf: rules.etagOf };
  },
  entity: (rule) => rule,
  entryWarnings: ruleEntryWarnings,
});

export const STATES = ruleResource("states", "state");
export const QUALITIES = ruleResource("qualities", "quality");

export const ILLUSTRATIONS: CatalogResource<Illustration, IllustrationEntity> =
  {
    catalog: illustrationsCatalog,
    worldOf: (entry) => entry.world,
    catalogs: async (dataDir) => {
      const { names } = await listWorlds(dataDir);
      return [null, ...names].map(illustrationsCatalog);
    },
    shows: (dataDir, world) => {
      const listed = hasImage(dataDir, scopeOf(world));
      return (entry) => listed(illustrationEntrySchema.parse(entry));
    },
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
 * The entry `id` of `resource`; of two with one id, the first, or the first of
 * `world`'s catalog when one is given.
 */
export async function getEntry<Item extends { id: string }, Entity>(
  resource: CatalogResource<Item, Entity>,
  content: Content,
  id: string,
  world?: string | null,
): Promise<EntryResult<Entity>> {
  const { items, etagOf } = await resource.read(content);
  const item = items.find(
    (i) =>
      i.id === id &&
      (world === undefined || resource.worldOf(resource.entity(i)) === world),
  );
  if (!item) return notFound;
  return {
    ok: true,
    entity: resource.entity(item),
    etag: etagOf(item),
    warnings: await resource.entryWarnings(content, item),
  };
}
