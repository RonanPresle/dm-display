import type { RuleEntry, SharedRules, TalentRecord } from "@dm-display/shared";
import { resolveTalentLocale, type TalentLanguage } from "./talentDisplay";
import type { TalentLookup } from "./talentLookup";

export type ResolvedRule = {
  type: string;
  typeLabel: string;
  entry: RuleEntry;
};

export type RuleLookup = {
  get: (type: string, id: string) => ResolvedRule | undefined;
  getTalent?: (id: string) => TalentRecord | undefined;
  talentLanguage?: TalentLanguage;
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

export function withTalentLookup(
  ruleLookup: RuleLookup,
  talentLookup: TalentLookup,
  talentLanguage: TalentLanguage = "fr",
): RuleLookup {
  return {
    get: (type, id) => {
      if (normalize(type) !== "talents") return ruleLookup.get(type, id);
      const t = talentLookup.get(id);
      if (!t) return undefined;
      const { text } = resolveTalentLocale(t, talentLanguage);
      return {
        type: "talents",
        typeLabel: "Talent",
        entry: { id: t.id, name: text.name, description: text.description },
      };
    },
    getTalent: (id) => talentLookup.get(id),
    talentLanguage,
  };
}
