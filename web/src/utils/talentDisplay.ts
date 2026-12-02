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
  return {
    lang: preferred,
    text: talent[preferred]!,
    isFallback: false,
    hasBoth: Boolean(talent.fr && talent.en),
  };
}
