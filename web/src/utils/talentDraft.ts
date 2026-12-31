/** A talent as its editor holds it, and how that editor reads and writes it. */
import {
  apiTalentResponseSchema,
  englishText,
  frenchText,
  type Talent,
  type TalentActivation,
  type TalentRecord,
} from "@dm-display/shared";
import type { Refusal } from "./apiResponse";
import { issuesOn } from "./editorState";
import {
  createTalent,
  deleteTalent,
  getTalent,
  replaceTalent,
} from "../api/client";
import type { CreateAccess, EntryAccess } from "../hooks/useEntryEditor";

export type TalentDraft = {
  nameFr: string;
  nameEn: string;
  tier: number;
  activation: TalentActivation;
  ranked: boolean;
  descriptionFr: string;
  descriptionEn: string;
};

export const talentDraft = (talent: Talent): TalentDraft => ({
  nameFr: frenchText(talent.name) ?? "",
  nameEn: englishText(talent.name) ?? "",
  tier: talent.tier,
  activation: talent.activation,
  ranked: talent.ranked,
  descriptionFr: frenchText(talent.description) ?? "",
  descriptionEn: englishText(talent.description) ?? "",
});

/** A refusal's issues: under the field that shows them, else in the footer. */
export function talentIssues(refusal: Refusal | null) {
  const name = issuesOn(refusal, "name");
  const description = issuesOn(refusal, "description");
  const shown = new Set([...name, ...description]);
  const others = refusal?.issues.filter((i) => !shown.has(i)) ?? [];
  return { name, description, others };
}

const EMPTY_DRAFT: TalentDraft = {
  nameFr: "",
  nameEn: "",
  tier: 1,
  activation: "passive",
  ranked: false,
  descriptionFr: "",
  descriptionEn: "",
};

/** A missing name stays blank: the suffix alone names nothing. */
const suffixed = (name: string, suffix: string) => name && `${name}${suffix}`;

/** A new talent's draft: blank, or a copy of `source` under its own name. */
export function newTalentDraft(source: TalentRecord | null): TalentDraft {
  if (!source) return EMPTY_DRAFT;
  const draft = talentDraft(source);
  return {
    ...draft,
    // Game data, not interface text: each name is marked in its own Language.
    nameFr: suffixed(draft.nameFr, " (maison)"),
    nameEn: suffixed(draft.nameEn, " (homebrew)"),
  };
}

/** The draft's fields; the server drops the blank languages. */
export const newTalentBody = (draft: TalentDraft): Omit<Talent, "id"> => ({
  tier: draft.tier,
  activation: draft.activation,
  ranked: draft.ranked,
  name: { fr: draft.nameFr, en: draft.nameEn },
  description: { fr: draft.descriptionFr, en: draft.descriptionEn },
});

/** `talent` with the draft's fields. */
export const talentBody = (draft: TalentDraft, talent: Talent): Talent => ({
  ...talent,
  ...newTalentBody(draft),
});

const talentReply = apiTalentResponseSchema.transform(
  ({ talent, warnings }) => ({ entry: talent, warnings }),
);

export const talentAccess = (id: string): EntryAccess<Talent, TalentDraft> => ({
  load: (fetchFn, signal) => getTalent(id, fetchFn, signal),
  replace: (draft, talent, etag, fetchFn) =>
    replaceTalent(talentBody(draft, talent), etag, fetchFn),
  remove: (talent, etag, fetchFn) => deleteTalent(talent.id, etag, fetchFn),
  schema: talentReply,
  toDraft: talentDraft,
});

export const newTalentAccess = (
  source: TalentRecord | null,
): CreateAccess<Talent, TalentDraft> => ({
  draft: newTalentDraft(source),
  create: (draft, fetchFn) => createTalent(newTalentBody(draft), fetchFn),
  schema: talentReply,
});
