import { pickText, type TalentRecord } from "@dm-display/shared";
import type { Language } from "./language";

/** A talent's name and description in `language`, or their fallback. */
export const pickTalentText = (
  talent: Pick<TalentRecord, "name" | "description">,
  language: Language,
) => ({
  name: pickText(talent.name, language),
  description: pickText(talent.description, language),
});

export function sortTalents(
  talents: readonly TalentRecord[],
  language: Language,
): TalentRecord[] {
  const nameOf = (t: TalentRecord) => pickText(t.name, language).text;
  return talents.toSorted(
    (a, b) =>
      a.tier - b.tier ||
      nameOf(a).localeCompare(nameOf(b)) ||
      a.id.localeCompare(b.id),
  );
}
