import {
  createReferenceResolver,
  type RuleMarkupType,
} from "@dm-display/shared";
import type { Language } from "./language";
import { collatorFor, normalizeForSearch } from "./textSearch";

export type ReferenceType =
  RuleMarkupType | "talents" | "npcs" | "illustrations";

/** What the World holds, beside the rules: NPCs and Illustrations. */
export const isWorldType = (
  type: ReferenceType,
): type is "npcs" | "illustrations" =>
  type === "npcs" || type === "illustrations";

/** One entry the Reference picker offers, its texts built by the caller. */
export type PickerReference = {
  type: ReferenceType;
  id: string;
  /** In the field's Language; also the default label. */
  name: string;
  /** In the other Language; empty when there is none. */
  otherName: string;
  /** Short plain text. */
  description: string;
  /** Citable, so it resolves, but not offered. */
  unlisted?: boolean;
};

const listed = (references: readonly PickerReference[]) =>
  references.filter((r) => !r.unlisted);

/** The order of the type filter. */
const TYPES: readonly ReferenceType[] = [
  "npcs",
  "illustrations",
  "states",
  "qualities",
  "skills",
  "talents",
];

/** The types `references` offers, in filter order. */
export const referenceTypes = (
  references: readonly PickerReference[],
): ReferenceType[] =>
  TYPES.filter((type) => listed(references).some((r) => r.type === type));

/** What the World holds is listed before the rules. */
const groupOf = ({ type }: PickerReference) => (isWorldType(type) ? 0 : 1);

const MAX_RESULTS = 50;

/**
 * The entries of `filter` whose name in either Language or id holds `query`,
 * those with a word starting with it first.
 */
export function searchReferences(
  references: readonly PickerReference[],
  query: string,
  filter: ReferenceType | "all",
  language: Language,
): PickerReference[] {
  const needle = normalizeForSearch(query.trim());
  const names = (r: PickerReference) =>
    normalizeForSearch(`${r.name} ${r.otherName}`);
  const starts = (r: PickerReference) =>
    needle !== "" &&
    names(r)
      .split(/\s+/)
      .some((word) => word.startsWith(needle));
  const collator = collatorFor(language);
  return listed(references)
    .filter(
      (r) =>
        (filter === "all" || r.type === filter) &&
        `${names(r)} ${r.id}`.includes(needle),
    )
    .toSorted(
      (a, b) =>
        Number(starts(b)) - Number(starts(a)) ||
        groupOf(a) - groupOf(b) ||
        collator.compare(a.name, b.name),
    )
    .slice(0, MAX_RESULTS);
}

/**
 * How many distinct References of `text` name none of `references`, read as
 * the server reads them.
 */
export function countUnresolved(
  text: string,
  references: readonly PickerReference[],
): number {
  const ids = (type: ReferenceType) =>
    references.filter((r) => r.type === type).map(({ id }) => ({ id }));
  const rules = (type: RuleMarkupType) =>
    ids(type).map(({ id }) => ({ id, name: "", description: "" }));
  const { unresolved } = createReferenceResolver({
    states: rules("states"),
    qualities: rules("qualities"),
    // Only ids matter here; a Skill just has one more required field.
    skills: ids("skills").map(({ id }) => ({
      id,
      name: "",
      characteristic: "brawn",
    })),
    talents: ids("talents"),
    npcs: {
      world: "",
      all: ids("npcs").map(({ id }) => ({ world: "", filename: id })),
    },
    illustrations: ids("illustrations"),
  });
  return unresolved(text).length;
}
