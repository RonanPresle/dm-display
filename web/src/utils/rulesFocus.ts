import { loadRuleChip, type RuleChip } from "./ruleChipPrefs";
import type { ListedRule } from "./ruleSearch";

/** The Rule entry a go-to link opens the Rules drawer on. */
export type RulesFocus = { type: string; id: string };

/** The drawer's search state: the highlight is part of it, so edits drop it. */
export type RulesSearchState = {
  chip: string;
  query: string;
  /** `type:id` of the entry shown first with an accent border, if any. */
  highlight: string | null;
};

export const ruleKey = (rule: { type: string; id: string }) =>
  `${rule.type}:${rule.id}`;

/**
 * Where the drawer opens: on the last chip with an empty search, or, for a
 * go-to link, on the entry's chip with its name (in the screen Language)
 * searched. An entry that no longer exists opens it the ordinary way.
 */
export function rulesStartState(
  focus: RulesFocus | null,
  rules: readonly ListedRule[],
  storedChip: RuleChip = loadRuleChip(),
): RulesSearchState {
  const target =
    focus && rules.find((r) => r.type === focus.type && r.id === focus.id);
  return target
    ? { chip: target.type, query: target.name.text, highlight: ruleKey(target) }
    : { chip: storedChip, query: "", highlight: null };
}

/** `rules` with the highlighted entry first, the others in their order. */
export function highlightFirst(
  rules: ListedRule[],
  highlight: string | null,
): ListedRule[] {
  if (highlight === null) return rules;
  return [
    ...rules.filter((r) => ruleKey(r) === highlight),
    ...rules.filter((r) => ruleKey(r) !== highlight),
  ];
}

/** An edit of the search or a change of chip. */
export const dropHighlight = (s: RulesSearchState): RulesSearchState => ({
  ...s,
  highlight: null,
});
