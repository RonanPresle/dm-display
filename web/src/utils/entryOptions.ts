/** The choices of a select over Rules entries, by id. */
import { pickText, type FreeText } from "@dm-display/shared";
import type { SelectOption } from "../components/ui/Select";
import type { Language } from "./language";

type Named = { id: string; name: FreeText; isCustom?: boolean };

/** The merged Official and Custom entries by name, Custom ones starred. */
export const entryOptions = (
  entries: readonly Named[],
  language: Language,
): SelectOption[] =>
  entries
    .map((e) => ({
      value: e.id,
      label: `${pickText(e.name, language).text}${e.isCustom ? " ★" : ""}`,
    }))
    .sort((a, b) => a.label.localeCompare(b.label, language));

/**
 * `options` after a blank choice, `none`. An `id` no list holds stays chosen,
 * to be kept or replaced.
 */
export const offeredOptions = (
  options: readonly SelectOption[],
  id: string,
  none: string,
): SelectOption[] => [
  { value: "", label: none },
  ...(id && !options.some((o) => o.value === id)
    ? [{ value: id, label: id }]
    : []),
  ...options,
];
