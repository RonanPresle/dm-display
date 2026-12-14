import { z } from "zod";
import { readPref, writePref, type PrefStorage } from "./prefStorage";

/** The GM screen's Languages; French is the Source language. */
export const LANGUAGES = ["fr", "en"] as const;
export type Language = (typeof LANGUAGES)[number];

/** Kept apart from the combat state so its migrations never touch it. */
export const LANGUAGE_STORAGE_KEY = "dm-display:language:v1";

const storedLanguageSchema = z.enum(LANGUAGES).catch("fr");

export const parseStoredLanguage = (raw: string | null): Language =>
  storedLanguageSchema.parse(raw);

export const otherLanguage = (language: Language): Language =>
  language === "fr" ? "en" : "fr";

export const loadLanguage = (storage?: Pick<PrefStorage, "getItem">) =>
  parseStoredLanguage(readPref(LANGUAGE_STORAGE_KEY, storage));

export const saveLanguage = (
  language: Language,
  storage?: Pick<PrefStorage, "setItem">,
) => writePref(LANGUAGE_STORAGE_KEY, language, storage);
