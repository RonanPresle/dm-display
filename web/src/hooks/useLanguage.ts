import { useCallback, useEffect, useState } from "react";
import {
  loadLanguage,
  otherLanguage,
  saveLanguage,
  type Language,
} from "../utils/language";

/** The GM screen's Language, saved on change and applied to `<html lang>`. */
export function useLanguage() {
  const [language, setState] = useState(loadLanguage);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = useCallback((next: Language) => {
    setState(next);
    saveLanguage(next);
  }, []);

  const toggle = useCallback(
    () => setLanguage(otherLanguage(language)),
    [language, setLanguage],
  );

  return { language, setLanguage, toggle };
}
