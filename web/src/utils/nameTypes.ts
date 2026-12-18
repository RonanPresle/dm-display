import type { NameSection } from "./nameGenerator";

/** Every type the drawer can offer, in the order it lists them. */
export const NAME_TYPE_ORDER = [
  "human",
  "elf",
  "dwarf",
  "demon",
  "angel",
  "deity",
  "robot",
  "pet",
] as const;

export type NameTypeKey = (typeof NAME_TYPE_ORDER)[number];

/** The types whose data exists, in drawer order: later types appear as they land. */
export function availableNameTypes(
  sections: Readonly<Record<string, NameSection>>,
): NameTypeKey[] {
  return NAME_TYPE_ORDER.filter((id) => id in sections);
}
