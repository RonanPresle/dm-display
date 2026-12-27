import { parseRuleMarkup, pickText, type FreeText } from "@dm-display/shared";
import { Fragment } from "react";
import { useCatalog } from "../i18n/useCatalog";
import { EMPTY_RULE_LOOKUP, type RuleLookup } from "../utils/ruleLookup";
import { RuleReference } from "./RuleReference";

export type GameTextProps = { text: FreeText; ruleLookup?: RuleLookup };

/**
 * A name or short plain text of the game data in the chosen Language, with its
 * References but no Markdown. A text with no Translation shows its Source
 * language with that `lang` and no badge.
 */
export function GameText({
  text,
  ruleLookup = EMPTY_RULE_LOOKUP,
}: GameTextProps) {
  const { language } = useCatalog();
  const picked = pickText(text, language);
  return (
    <span lang={picked.lang}>
      {parseRuleMarkup(picked.text).map((seg, i) =>
        seg.kind === "text" ? (
          <Fragment key={i}>{seg.text}</Fragment>
        ) : (
          <RuleReference
            key={i}
            type={seg.type}
            id={seg.id}
            display={seg.display}
            lookup={ruleLookup}
          />
        ),
      )}
    </span>
  );
}
