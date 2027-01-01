/** A state, quality or Skill as its editor holds it, and how that editor reads and writes it. */
import {
  apiQualityResponseSchema,
  apiSkillResponseSchema,
  apiStateResponseSchema,
  englishText,
  frenchText,
  type Characteristic,
  type RuleEntry,
  type SkillEntry,
} from "@dm-display/shared";
import {
  createRuleEntry,
  createSkill,
  deleteRule,
  getRule,
  replaceRuleEntry,
  replaceSkill,
  type RuleKind,
} from "../api/client";
import type {
  CreateAccess,
  EntryAccess,
  EntryBody,
} from "../hooks/useEntryEditor";
import { deleted, outcomeOf, type Schema } from "./apiResponse";
import { customCopyNames } from "./customCopyNames";

export type Rule = RuleEntry | SkillEntry;

export type RuleDraft = {
  nameFr: string;
  nameEn: string;
  descriptionFr: string;
  descriptionEn: string;
  /** Only a Skill's is sent. */
  characteristic: Characteristic;
};

const EMPTY_DRAFT: RuleDraft = {
  nameFr: "",
  nameEn: "",
  descriptionFr: "",
  descriptionEn: "",
  characteristic: "brawn",
};

export const ruleDraft = (rule: Rule): RuleDraft => ({
  nameFr: frenchText(rule.name) ?? "",
  nameEn: englishText(rule.name) ?? "",
  descriptionFr: frenchText(rule.description ?? "") ?? "",
  descriptionEn: englishText(rule.description ?? "") ?? "",
  characteristic:
    "characteristic" in rule ? rule.characteristic : EMPTY_DRAFT.characteristic,
});

/** A new Rule's draft: blank, or a copy of `source` under its own name. */
function newRuleDraft(source: Rule | null): RuleDraft {
  if (!source) return EMPTY_DRAFT;
  const draft = ruleDraft(source);
  return { ...draft, ...customCopyNames(draft) };
}

/** The draft's fields; the server drops the blank languages. */
const ruleBody = (draft: RuleDraft) => ({
  name: { fr: draft.nameFr, en: draft.nameEn },
  description: { fr: draft.descriptionFr, en: draft.descriptionEn },
});

const skillBody = (draft: RuleDraft) => ({
  ...ruleBody(draft),
  characteristic: draft.characteristic,
});

const REPLIES: Record<RuleKind, Schema<EntryBody<Rule>>> = {
  states: apiStateResponseSchema.transform(({ state, warnings }) => ({
    entry: state,
    warnings,
  })),
  qualities: apiQualityResponseSchema.transform(({ quality, warnings }) => ({
    entry: quality,
    warnings,
  })),
  skills: apiSkillResponseSchema.transform(({ skill, warnings }) => ({
    entry: skill,
    warnings,
  })),
};

export const ruleAccess = (
  kind: RuleKind,
  id: string,
): EntryAccess<Rule, RuleDraft> => ({
  load: (fetchFn, signal) =>
    outcomeOf(REPLIES[kind])(getRule(kind, id, fetchFn, signal)),
  replace: (draft, rule, etag, fetchFn) =>
    outcomeOf(REPLIES[kind])(
      kind === "skills"
        ? replaceSkill({ ...rule, ...skillBody(draft) }, etag, fetchFn)
        : replaceRuleEntry(
            kind,
            { id: rule.id, ...ruleBody(draft) },
            etag,
            fetchFn,
          ),
    ),
  remove: (rule, etag, fetchFn) =>
    deleted(deleteRule(kind, rule.id, etag, fetchFn)),
  toDraft: ruleDraft,
});

export const newRuleAccess = (
  kind: RuleKind,
  source: Rule | null,
): CreateAccess<Rule, RuleDraft> => ({
  draft: newRuleDraft(source),
  create: (draft, fetchFn) =>
    outcomeOf(REPLIES[kind])(
      kind === "skills"
        ? createSkill(skillBody(draft), fetchFn)
        : createRuleEntry(kind, ruleBody(draft), fetchFn),
    ),
});
