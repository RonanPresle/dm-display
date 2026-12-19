import type {
  ApiRulesResponse,
  RuleEntry,
  SharedRules,
  SkillEntry,
  TalentRecord,
} from "@dm-display/shared";
import type { Catalog } from "../i18n/catalog";
import type { TalentLookup } from "./talentLookup";

export type ResolvedRule = {
  type: string;
  entry: RuleEntry;
};

export type RuleLookup = {
  get: (type: string, id: string) => ResolvedRule | undefined;
  getTalent: (id: string) => TalentRecord | undefined;
  /** The Skills of Common, by id. */
  getSkill: (id: string) => SkillEntry | undefined;
};

const normalize = (value: string): string => value.trim().toLowerCase();

export function createRuleLookup(rules: SharedRules): RuleLookup {
  const byType = new Map<string, Map<string, ResolvedRule>>();
  for (const [typeKey, category] of Object.entries(rules)) {
    const entries = new Map<string, ResolvedRule>();
    for (const entry of category.entries) {
      entries.set(normalize(entry.id), {
        type: category.type,
        entry,
      });
    }
    byType.set(normalize(typeKey), entries);
  }
  return {
    get: (type, id) => byType.get(normalize(type))?.get(normalize(id)),
    getTalent: () => undefined,
    getSkill: () => undefined,
  };
}

/** The citable Rules by markup type, labelled by the catalog; empty blocks dropped. */
export const ruleCategories = (
  rules: Pick<ApiRulesResponse, "states" | "qualities"> & {
    skills: readonly SkillEntry[];
  },
  catalog: Catalog,
): SharedRules =>
  Object.fromEntries(
    (["states", "qualities", "skills"] as const)
      .map(
        (type) =>
          [
            type,
            rules[type].map(({ id, name, description, source }) => ({
              id,
              name,
              // A Custom Skill may have none: an empty text, shown as nothing.
              description: description ?? "",
              source,
            })),
          ] as const,
      )
      .filter(([, entries]) => entries.length > 0)
      .map(([type, entries]) => [
        type,
        { type, label: catalog.rules[type], entries },
      ]),
  );

export const EMPTY_RULE_LOOKUP: RuleLookup = createRuleLookup({});

export function withTalentLookup(
  ruleLookup: RuleLookup,
  talentLookup: TalentLookup,
): RuleLookup {
  return { ...ruleLookup, getTalent: (id) => talentLookup.get(id) };
}

export function withSkills(
  ruleLookup: RuleLookup,
  skills: readonly SkillEntry[],
): RuleLookup {
  const byId = new Map(skills.map((s) => [normalize(s.id), s]));
  return { ...ruleLookup, getSkill: (id) => byId.get(normalize(id)) };
}
