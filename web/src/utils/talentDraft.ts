/** A talent as its editor holds it, and how that editor reads and writes it. */
import {
  apiTalentResponseSchema,
  englishText,
  frenchText,
  type Talent,
  type TalentActivation,
  type TalentRecord,
} from "@dm-display/shared";
import {
  createTalent,
  deleteTalent,
  getTalent,
  replaceTalent,
} from "../api/client";
import type { CreateAccess, EntryAccess } from "../hooks/useEntryEditor";
import { deleted, outcomeOf } from "./apiResponse";
import { customCopyNames } from "./customCopyNames";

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

const EMPTY_DRAFT: TalentDraft = {
  nameFr: "",
  nameEn: "",
  tier: 1,
  activation: "passive",
  ranked: false,
  descriptionFr: "",
  descriptionEn: "",
};

/** A new talent's draft: blank, or a copy of `source` under its own name. */
export function newTalentDraft(source: TalentRecord | null): TalentDraft {
  if (!source) return EMPTY_DRAFT;
  const draft = talentDraft(source);
  return {
    ...draft,
    ...customCopyNames(draft),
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

const talentOutcome = outcomeOf(
  apiTalentResponseSchema.transform(({ talent, warnings }) => ({
    entry: talent,
    warnings,
  })),
);

export const talentAccess = (id: string): EntryAccess<Talent, TalentDraft> => ({
  load: (fetchFn, signal) => talentOutcome(getTalent(id, fetchFn, signal)),
  replace: (draft, talent, etag, fetchFn) =>
    talentOutcome(replaceTalent(talentBody(draft, talent), etag, fetchFn)),
  remove: (talent, etag, fetchFn) =>
    deleted(deleteTalent(talent.id, etag, fetchFn)),
  toDraft: talentDraft,
});

export const newTalentAccess = (
  source: TalentRecord | null,
): CreateAccess<Talent, TalentDraft> => ({
  draft: newTalentDraft(source),
  create: (draft, fetchFn) =>
    talentOutcome(createTalent(newTalentBody(draft), fetchFn)),
});
