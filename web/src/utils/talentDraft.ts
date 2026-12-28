/** A talent as its editor holds it, and how that editor reads and writes it. */
import {
  apiTalentResponseSchema,
  englishText,
  frenchText,
  type Talent,
  type TalentActivation,
} from "@dm-display/shared";
import type { Refusal } from "./apiResponse";
import { issuesOn } from "./editorState";
import { deleteTalent, getTalent, replaceTalent } from "../api/client";
import type { EntryAccess } from "../hooks/useEntryEditor";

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

/** `talent` with the draft's fields; the server drops the blank languages. */
export const talentBody = (draft: TalentDraft, talent: Talent): Talent => ({
  ...talent,
  tier: draft.tier,
  activation: draft.activation,
  ranked: draft.ranked,
  name: { fr: draft.nameFr, en: draft.nameEn },
  description: { fr: draft.descriptionFr, en: draft.descriptionEn },
});

export const talentAccess = (id: string): EntryAccess<Talent, TalentDraft> => ({
  load: (fetchFn, signal) => getTalent(id, fetchFn, signal),
  replace: (draft, talent, etag, fetchFn) =>
    replaceTalent(talentBody(draft, talent), etag, fetchFn),
  remove: (talent, etag, fetchFn) => deleteTalent(talent.id, etag, fetchFn),
  schema: apiTalentResponseSchema.transform(({ talent, warnings }) => ({
    entry: talent,
    warnings,
  })),
  toDraft: talentDraft,
});
