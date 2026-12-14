import { createContext, use } from "react";
import { otherLanguage, type Language } from "../utils/language";
import { CATALOGS } from "./catalog";

/** The GM screen's current Language; French until the App provides one. */
export const LanguageContext = createContext<Language>("fr");

/**
 * The catalog of the current Language (`tx`) and of the other one (`txAlt`),
 * which stable-width labels render invisibly.
 */
export function useCatalog() {
  const language = use(LanguageContext);
  return {
    language,
    tx: CATALOGS[language],
    txAlt: CATALOGS[otherLanguage(language)],
  };
}
