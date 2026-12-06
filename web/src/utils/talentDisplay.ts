import type {
  LocalizedTalentText,
  TalentActivation,
  TalentRecord,
} from "@dm-display/shared";

export type TalentLanguage = "fr" | "en";

export const ACTIVATION_LABELS: Record<TalentActivation, string> = {
  passive: "Passive",
  "active-action": "Active (Action)",
  "active-maneuver": "Active (Maneuver)",
  "active-incidental": "Active (Incidental)",
  "active-incidental-out-of-turn": "Active (Incidental, Out of Turn)",
};

export function resolveTalentLocale(
  talent: Pick<TalentRecord, "fr" | "en">,
  preferred: TalentLanguage,
): {
  lang: TalentLanguage;
  text: LocalizedTalentText;
  isFallback: boolean;
  hasBoth: boolean;
} {
  const hasBoth = Boolean(talent.fr && talent.en);
  const primary = talent[preferred];
  if (primary) {
    return { lang: preferred, text: primary, isFallback: false, hasBoth };
  }
  const fallback: TalentLanguage = preferred === "fr" ? "en" : "fr";
  const text = talent[fallback];
  if (!text) throw new Error("Talent has neither fr nor en text");
  return { lang: fallback, text, isFallback: true, hasBoth };
}

export function sortTalents(
  talents: readonly TalentRecord[],
  lang: TalentLanguage,
): TalentRecord[] {
  const nameOf = (t: TalentRecord) => resolveTalentLocale(t, lang).text.name;
  return talents.toSorted(
    (a, b) =>
      a.tier - b.tier ||
      nameOf(a).localeCompare(nameOf(b)) ||
      a.id.localeCompare(b.id),
  );
}
