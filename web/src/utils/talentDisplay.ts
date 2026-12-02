import type { LocalizedTalentText, TalentRecord } from "@dm-display/shared";

export type TalentLanguage = "fr" | "en";

export type ResolvedTalentLocale = {
  lang: TalentLanguage;
  text: LocalizedTalentText;
  isFallback: boolean;
  hasBoth: boolean;
};

export function resolveTalentLocale(
  talent: Pick<TalentRecord, "fr" | "en">,
  preferred: TalentLanguage,
): ResolvedTalentLocale {
  const hasBoth = Boolean(talent.fr && talent.en);
  const primary = talent[preferred];
  if (primary) {
    return { lang: preferred, text: primary, isFallback: false, hasBoth };
  }
  const fallback: TalentLanguage = preferred === "fr" ? "en" : "fr";
  return { lang: fallback, text: talent[fallback]!, isFallback: true, hasBoth };
}

export function sortTalents(
  talents: readonly TalentRecord[],
  lang: TalentLanguage,
): TalentRecord[] {
  return talents.toSorted(
    (a, b) =>
      a.tier - b.tier ||
      resolveTalentLocale(a, lang).text.name.localeCompare(
        resolveTalentLocale(b, lang).text.name,
      ) ||
      a.id.localeCompare(b.id),
  );
}
