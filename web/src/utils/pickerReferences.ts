/** The Reference picker's entries an editor builds from the loaded Rules. */
import {
  englishText,
  frenchText,
  pickText,
  renderRuleMarkupPlainText,
  type FreeText,
} from "@dm-display/shared";
import type { Language } from "./language";
import type { PickerReference, ReferenceType } from "./referencePicker";
import type { RuleSources } from "./ruleLookup";

type Citable = { id: string; name: FreeText; description?: FreeText };

/** Markdown marks, not the `_` inside an id. */
const MARKS = /\*\*|(?<![\p{L}\p{N}])_|_(?![\p{L}\p{N}])/gu;

/**
 * The states, qualities, Skills and talents of `sources`, their texts for a
 * field in `lang`.
 */
export function ruleReferences(
  sources: RuleSources,
  lang: Language,
): PickerReference[] {
  const lists: [ReferenceType, readonly Citable[]][] = [
    ["states", sources.states],
    ["qualities", sources.qualities],
    ["skills", sources.skills],
    ["talents", sources.talents],
  ];
  const names = new Map(
    lists.flatMap(([type, entries]) =>
      entries.map((e) => [`${type}:${e.id}`, pickText(e.name, lang).text]),
    ),
  );
  const plain = (text: FreeText) =>
    renderRuleMarkupPlainText(pickText(text, lang).text, (type, id) =>
      names.get(`${type}:${id}`),
    ).replace(MARKS, "");
  const otherName = (name: FreeText) => {
    const other = lang === "fr" ? englishText(name) : frenchText(name);
    return other === pickText(name, lang).text ? "" : (other ?? "");
  };
  return lists.flatMap(([type, entries]) =>
    entries.map(({ id, name, description }) => ({
      type,
      id,
      name: pickText(name, lang).text,
      otherName: otherName(name),
      description: description === undefined ? "" : plain(description),
    })),
  );
}
