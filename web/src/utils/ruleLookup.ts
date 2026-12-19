import {
  createReferenceResolver,
  type ApiRulesResponse,
  type ReferenceSources,
  type Resolution,
  type RuleEntry,
  type SharedRules,
  type SkillEntry,
  type TalentRecord,
} from "@dm-display/shared";
import type { Catalog } from "../i18n/catalog";

export type ResolvedRule = {
  type: string;
  entry: RuleEntry;
};

/** The Rules, Skills and talents References resolve against. */
export type RuleSources = Omit<
  ReferenceSources<TalentRecord, never, never>,
  "npcs" | "illustrations"
>;

export type RuleLookup = {
  /** What `[[<type>:<id>]]` names: a Rule, a talent, or nothing. */
  resolve: (type: string, id: string) => Resolution<TalentRecord>;
  get: (type: string, id: string) => ResolvedRule | undefined;
  getTalent: (id: string) => TalentRecord | undefined;
  /** The Skills of Common, by id. */
  getSkill: (id: string) => SkillEntry | undefined;
  /** What it resolves against, for a Scenario resolver that adds NPCs and Illustrations. */
  sources: RuleSources;
};

/** The read API over the shared Reference resolver. */
export function createRuleLookup(sources: RuleSources): RuleLookup {
  const { resolve } = createReferenceResolver(sources);
  return {
    resolve,
    get: (type, id) => {
      const r = resolve(type, id);
      return r.kind === "rule"
        ? { type: r.ruleType, entry: r.entry }
        : undefined;
    },
    getTalent: (id) => {
      const r = resolve("talents", id);
      return r.kind === "talent" ? r.talent : undefined;
    },
    getSkill: (id) => {
      const r = resolve("skills", id);
      return r.kind === "rule" ? r.skill : undefined;
    },
    sources,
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

export const EMPTY_RULE_LOOKUP: RuleLookup = createRuleLookup({
  states: [],
  qualities: [],
  skills: [],
  talents: [],
});
