import { pickText, type TalentRecord } from "@dm-display/shared";

export type TalentLanguage = "fr" | "en";

/** A talent's name and description in `language`, or their fallback. */
export const pickTalentText = (
  talent: Pick<TalentRecord, "name" | "description">,
  language: TalentLanguage,
) => ({
  name: pickText(talent.name, language),
  description: pickText(talent.description, language),
});

export function sortTalents(
  talents: readonly TalentRecord[],
  lang: TalentLanguage,
): TalentRecord[] {
  const nameOf = (t: TalentRecord) => pickText(t.name, lang).text;
  return talents.toSorted(
    (a, b) =>
      a.tier - b.tier ||
      nameOf(a).localeCompare(nameOf(b)) ||
      a.id.localeCompare(b.id),
  );
}
