import { z } from "zod";

const text = z.string().trim().min(1);

/** The languages game data is written in; French is the Source language. */
export type TextLanguage = "fr" | "en";

/** Free text (ADR 0003): a French string, or `{ fr, en }` with at least one. */
export const freeTextSchema = z
  .union([
    text,
    z
      .object({ fr: text.optional(), en: text.optional() })
      .refine((t) => t.fr !== undefined || t.en !== undefined),
  ])
  .meta({
    description:
      'French text, or { "fr": ..., "en": ... } with at least one of them.',
  });

export type FreeText = z.infer<typeof freeTextSchema>;

/** The text to show, its own language, and whether it stands in for `lang`. */
export type PickedText = {
  text: string;
  lang: TextLanguage;
  isFallback: boolean;
};

const variants = (t: FreeText): [TextLanguage, string][] => {
  if (typeof t === "string") return [["fr", t]];
  const out: [TextLanguage, string][] = [];
  if (t.fr !== undefined) out.push(["fr", t.fr]);
  if (t.en !== undefined) out.push(["en", t.en]);
  return out;
};

/** `lang` when present, else French, else English (only English exists). */
export function pickText(t: FreeText, lang: TextLanguage): PickedText {
  const all = variants(t);
  const [found, text] = all.find(([l]) => l === lang) ?? all[0] ?? ["fr", ""];
  return { text, lang: found, isFallback: found !== lang };
}

/** Every language variant of a text, French first. */
export const bothTexts = (t: FreeText): string[] =>
  variants(t).map(([, s]) => s);

/** The Source language text, if the text has one. */
export const frenchText = (t: FreeText): string | undefined =>
  typeof t === "string" ? t : t.fr;

/** The English Translation, if the text has one. */
export const englishText = (t: FreeText): string | undefined =>
  typeof t === "string" ? undefined : t.en;
