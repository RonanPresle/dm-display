import { parseRuleMarkup } from "@dm-display/shared";
import { Fragment } from "react";
import {
  EMPTY_RULE_LOOKUP,
  type ResolvedRule,
  type RuleLookup,
} from "../utils/ruleLookup";

export type RuleMarkupTextProps = {
  text: string;
  ruleLookup?: RuleLookup;
};

const TRIGGER_CLS =
  "cursor-pointer rounded-xs text-amber-200 underline decoration-dotted decoration-amber-400/80 underline-offset-2 hover:text-amber-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400";

function RuleTrigger({
  label,
}: {
  resolved: ResolvedRule;
  label: string;
}) {
  return (
    <button
      type="button"
      aria-expanded={false}
      aria-pressed={false}
      className={TRIGGER_CLS}
    >
      {label}
    </button>
  );
}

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
        return (
          <RuleTrigger
            key={i}
            resolved={resolved}
            label={seg.display ?? resolved.entry.name}
          />
        );
      })}
    </>
  );
}
