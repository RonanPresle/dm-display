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
  return (
    <>
      {parseRuleMarkup(text).map((seg, i) => {
        if (seg.kind === "text") return <Fragment key={i}>{seg.text}</Fragment>;
        const resolved = ruleLookup.get(seg.type, seg.id);
        if (!resolved) {
          return <Fragment key={i}>{seg.display ?? seg.id}</Fragment>;
        }
        return <Fragment key={i}>{seg.display ?? resolved.entry.name}</Fragment>;
      })}
    </>
  );
}
