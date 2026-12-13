import { pickText, type TalentRecord } from "@dm-display/shared";

export type TalentLanguage = "fr" | "en";

/** Name and description in `preferred`, each falling back on its own. */
export function resolveTalentLocale(
  talent: Pick<TalentRecord, "name" | "description">,
  preferred: TalentLanguage,
): {
  lang: TalentLanguage;
  text: { name: string; description: string };
  isFallback: boolean;
  hasBoth: boolean;
} {
  const name = pickText(talent.name, preferred);
  const description = pickText(talent.description, preferred);
  const isFallback = name.isFallback || description.isFallback;
  const other = preferred === "fr" ? "en" : "fr";
  const hasOther =
    !pickText(talent.name, other).isFallback ||
    !pickText(talent.description, other).isFallback;
  return {
    lang: isFallback ? other : preferred,
    text: { name: name.text, description: description.text },
    isFallback,
    hasBoth: !isFallback && hasOther,
  };
}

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
