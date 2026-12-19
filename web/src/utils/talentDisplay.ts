import {
  officialBookSchema,
  pickText,
  type OfficialBook,
  type TalentRecord,
} from "@dm-display/shared";
import type { Language } from "./language";
import { collatorFor } from "./textSearch";

/** A talent's name and description in `language`, or their fallback. */
export const pickTalentText = (
  talent: Pick<TalentRecord, "name" | "description">,
  language: Language,
) => ({
  name: pickText(talent.name, language),
  description: pickText(talent.description, language),
});

/** An Official talent's book by its catalog name; a Custom label as written. */
export function talentSourceLabel(
  talent: Pick<TalentRecord, "source" | "isCustom">,
  books: Record<OfficialBook, string>,
): string | undefined {
  if (talent.isCustom) return talent.source;
  const book = officialBookSchema.safeParse(talent.source);
  return book.success ? books[book.data] : talent.source;
}

export function sortTalents(
  talents: readonly TalentRecord[],
  language: Language,
): TalentRecord[] {
  const nameOf = (t: TalentRecord) => pickText(t.name, language).text;
  const { compare } = collatorFor(language);
  return talents.toSorted(
    (a, b) =>
      a.tier - b.tier || compare(nameOf(a), nameOf(b)) || compare(a.id, b.id),
  );
}
