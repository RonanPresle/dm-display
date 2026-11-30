import type { RuleEntry, SharedRules } from "@dm-display/shared";

export type ResolvedRule = {
  type: string;
  typeLabel: string;
  entry: RuleEntry;
};

export type RuleLookup = {
  get: (type: string, id: string) => ResolvedRule | undefined;
};

const normalize = (value: string): string => value.trim().toLowerCase();

export function createRuleLookup(rules: SharedRules): RuleLookup {
  const byType = new Map<string, Map<string, ResolvedRule>>();
  for (const [typeKey, category] of Object.entries(rules)) {
    const entries = new Map<string, ResolvedRule>();
    for (const entry of category.entries) {
      entries.set(normalize(entry.id), {
        type: category.type,
        typeLabel: category.label,
        entry,
      });
    }
    byType.set(normalize(typeKey), entries);
  }
  return {
    get: (type, id) => byType.get(normalize(type))?.get(normalize(id)),
  };
}

export const EMPTY_RULE_LOOKUP: RuleLookup = createRuleLookup({});
