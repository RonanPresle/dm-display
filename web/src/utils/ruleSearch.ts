import {
  pickText,
  type FreeText,
  type PickedText,
  type RuleCategory,
  type SharedRules,
} from "@dm-display/shared";
import type { Language } from "./language";
import { collatorFor, matchesSearch } from "./textSearch";

/** A rule as the Rules drawer lists it, in the screen Language. */
export type ListedRule = {
  id: string;
  type: string;
  typeLabel: string;
  name: PickedText;
  description: PickedText;
  /** Searched in both languages: the GM may know either name. */
  texts: readonly FreeText[];
};

/** Categories as given (the chip order), each one's rules by name in `language` order. */
export function listRules(
  rules: SharedRules,
  language: Language,
): { categories: RuleCategory[]; rules: ListedRule[] } {
  const { compare } = collatorFor(language);
  const categories = Object.values(rules);
  const listed = categories.flatMap((cat) =>
    cat.entries
      .map(({ id, name, description }) => ({
        id,
        type: cat.type,
        typeLabel: cat.label,
        name: pickText(name, language),
        description: pickText(description, language),
        texts: [name, description],
      }))
      .toSorted((a, b) => compare(a.name.text, b.name.text)),
  );
  return { categories, rules: listed };
}

/** Whether `rule` is of the selected `type` and matches `query`. */
export const matchesRule = (
  rule: ListedRule,
  type: string,
  query: string,
): boolean => rule.type === type && matchesSearch(query, rule.texts);
