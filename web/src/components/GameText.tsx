import { pickText, type FreeText } from "@dm-display/shared";
import { useCatalog } from "../i18n/useCatalog";
import type { RuleLookup } from "../utils/ruleLookup";
import { RuleMarkupText } from "./RuleMarkupText";

export type GameTextProps = { text: FreeText; ruleLookup?: RuleLookup };

/**
 * Game data text in the chosen Language, with its Rule markup. A text with no
 * Translation shows its Source language with that `lang` and no badge.
 */
export function GameText({ text, ruleLookup }: GameTextProps) {
  const { language } = useCatalog();
  const picked = pickText(text, language);
  return (
    <span lang={picked.lang}>
      <RuleMarkupText text={picked.text} ruleLookup={ruleLookup} />
    </span>
  );
}
