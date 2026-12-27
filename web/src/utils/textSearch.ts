import {
  bothTexts,
  renderRuleMarkupPlainText,
  type FreeText,
} from "@dm-display/shared";
import type { Language } from "./language";

/** Lowercase, without accents, so "etat" finds "État". */
export const normalizeForSearch = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/**
 * Whether `query` occurs in any of `texts`, in either language and as shown
 * (rule markup rendered). A blank query matches everything.
 */
export function matchesSearch(
  query: string,
  texts: readonly (FreeText | undefined)[],
): boolean {
  const needle = normalizeForSearch(query.trim());
  if (!needle) return true;
  return texts.some(
    (text) =>
      text !== undefined &&
      bothTexts(text).some((s) =>
        normalizeForSearch(renderRuleMarkupPlainText(s)).includes(needle),
      ),
  );
}

const collators = new Map<Language, Intl.Collator>();

/** The display-order collator of `language`, created once. */
export function collatorFor(language: Language): Intl.Collator {
  let collator = collators.get(language);
  if (!collator) {
    collator = new Intl.Collator(language);
    collators.set(language, collator);
  }
  return collator;
}
