import { useState } from "react";
import type { TalentLanguage } from "../utils/talentDisplay";

export const TALENT_LANG_STORAGE_KEY = "dm-display.talent-language";

function readInitial(): TalentLanguage {
  try {
    const stored = localStorage.getItem(TALENT_LANG_STORAGE_KEY);
    return stored === "fr" || stored === "en" ? stored : "fr";
  } catch {
    return "fr";
  }
}

export function useTalentLanguage() {
  const [language, setLanguage] = useState<TalentLanguage>(readInitial);
  return [language, setLanguage] as const;
}
