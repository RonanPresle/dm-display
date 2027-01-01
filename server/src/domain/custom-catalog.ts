/**
 * The Custom catalogs of Common (ADR 0005): what each one is, and how it joins
 * its Official list. `content.ts` reads through it and `catalog-resource.ts`
 * writes through it, so both agree on file, schema and Official ids.
 */
import {
  OFFICIAL_RULES,
  OFFICIAL_SKILLS,
  OFFICIAL_TALENTS,
  ruleEntrySchema,
  skillEntrySchema,
  talentSchema,
  type RuleEntry,
  type SkillEntry,
  type Talent,
  type ValidationWarning,
} from "@dm-display/shared";
import {
  readCatalogFile,
  type CatalogFile,
  type EntrySchema,
} from "../storage/catalog-file.ts";
import { SKILLS_FILE, TALENTS_FILE } from "../storage/layout.ts";
import { ruleFilePath } from "../storage/rules-files.ts";
import { warning } from "../storage/warnings.ts";

type CustomCatalog<T extends { id: string }> = {
  /** The catalog file, relative to DATA_DIR. */
  file: (dataDir: string) => Promise<string>;
  schema: EntrySchema<T>;
  official: readonly T[];
  /** The warning a dropped Custom entry gets. */
  duplicateId: "duplicateSkillId" | "duplicateTalentId" | "duplicateRuleId";
};

export const TALENT_CATALOG: CustomCatalog<Talent> = {
  file: () => Promise.resolve(TALENTS_FILE),
  schema: talentSchema,
  official: OFFICIAL_TALENTS,
  duplicateId: "duplicateTalentId",
};

export const SKILL_CATALOG: CustomCatalog<SkillEntry> = {
  file: () => Promise.resolve(SKILLS_FILE),
  schema: skillEntrySchema,
  official: OFFICIAL_SKILLS,
  duplicateId: "duplicateSkillId",
};

const ruleCatalog = (
  stem: "states" | "qualities",
): CustomCatalog<RuleEntry> => ({
  file: (dataDir) => ruleFilePath(dataDir, stem),
  schema: ruleEntrySchema,
  official: OFFICIAL_RULES[stem],
  duplicateId: "duplicateRuleId",
});

export const RULE_CATALOGS = {
  states: ruleCatalog("states"),
  qualities: ruleCatalog("qualities"),
};

/**
 * Official items, then Custom ones. An Official item has no file and no ETag;
 * the warnings are those of the file.
 */
export type MergedPart<T> = {
  items: T[];
  warnings: ValidationWarning[];
  fileOf: (item: T) => string | undefined;
  etagOf: (item: T) => string | undefined;
};

/**
 * The Official entries of `catalog` and the Custom ones of the `file` read at
 * `path`, each as `toItem` makes it. A Custom entry reusing an Official id, or
 * the id of an earlier one, is dropped with a warning on its id: Custom content
 * never replaces Official content, and the first Custom entry wins.
 */
export function mergeOfficial<T extends { id: string }, Item>(
  catalog: CustomCatalog<T>,
  path: string,
  file: CatalogFile<T>,
  toItem: (entry: T, isCustom: boolean) => Item,
): MergedPart<Item> {
  const seen = new Set(catalog.official.map((o) => o.id));
  const etags = new Map<Item, string>();
  const warnings = [...file.warnings];
  for (const { value, index, etag } of file.entries) {
    const { id } = value;
    if (seen.has(id)) {
      const field = `entries.${index}.id`;
      warnings.push(warning(path, catalog.duplicateId, { field, id }));
    } else {
      seen.add(id);
      etags.set(toItem(value, true), etag);
    }
  }
  return {
    items: [...catalog.official.map((o) => toItem(o, false)), ...etags.keys()],
    warnings,
    fileOf: (item) => (etags.has(item) ? path : undefined),
    etagOf: (item) => etags.get(item),
  };
}

/** `mergeOfficial` with the catalog's file as it is now; a missing one is empty. */
export async function readMerged<T extends { id: string }, Item>(
  dataDir: string,
  catalog: CustomCatalog<T>,
  toItem: (entry: T, isCustom: boolean) => Item,
): Promise<MergedPart<Item>> {
  const path = await catalog.file(dataDir);
  const file = await readCatalogFile(dataDir, path, catalog.schema);
  return mergeOfficial(catalog, path, file, toItem);
}
