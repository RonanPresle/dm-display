import type { ValidationWarning } from "@dm-display/shared";
import type { CatalogEntry } from "../storage/catalog-file.ts";
import { warning } from "../storage/warnings.ts";

/** A valid entry of a catalog file, and the file it comes from. */
export type CustomEntry<T> = CatalogEntry<T> & { path: string };

/** The warning a dropped Custom entry gets, by kind of content. */
export type DuplicateIdCode =
  "duplicateSkillId" | "duplicateTalentId" | "duplicateRuleId";

/**
 * The Custom entries that may join the Official ones (ADR 0005). An entry
 * reusing an Official id, or the id of an earlier Custom entry, is dropped
 * with `code` on its `entries.<i>.id` field: Custom content never replaces
 * Official content, and the first Custom entry wins.
 */
export function mergeOfficial<T extends { id: string }>(
  official: readonly { id: string }[],
  custom: readonly CustomEntry<T>[],
  code: DuplicateIdCode,
): { entries: CustomEntry<T>[]; warnings: ValidationWarning[] } {
  const seen = new Set(official.map((o) => o.id));
  const entries: CustomEntry<T>[] = [];
  const warnings: ValidationWarning[] = [];
  for (const e of custom) {
    const { id } = e.value;
    if (seen.has(id)) {
      const field = `entries.${e.index}.id`;
      warnings.push(warning(e.path, code, { field, id }));
    } else {
      seen.add(id);
      entries.push(e);
    }
  }
  return { entries, warnings };
}
