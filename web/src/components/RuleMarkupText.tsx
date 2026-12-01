import { parseRuleMarkup } from "@dm-display/shared";
import { Fragment } from "react";
import { EMPTY_RULE_LOOKUP, type RuleLookup } from "../utils/ruleLookup";

export type RuleMarkupTextProps = {
  text: string;
  ruleLookup?: RuleLookup;
};

export function RuleMarkupText({
  text,
  ruleLookup = EMPTY_RULE_LOOKUP,
}: RuleMarkupTextProps) {
  void ruleLookup;
  return (
    <>
      {parseRuleMarkup(text).map((seg, i) => (
        <Fragment key={i}>{seg.kind === "text" ? seg.text : seg.raw}</Fragment>
      ))}
    </>
  );
}
