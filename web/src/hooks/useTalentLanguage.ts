import { useState } from "react";
import type { TalentLanguage } from "../utils/talentDisplay";

export const TALENT_LANG_STORAGE_KEY = "dm-display.talent-language";

function readInitial(): TalentLanguage {
  return (
    (localStorage.getItem(TALENT_LANG_STORAGE_KEY) as TalentLanguage | null) ??
    "fr"
  );
}

export function useTalentLanguage() {
  const [language, setLanguage] = useState<TalentLanguage>(readInitial);
  return [language, setLanguage] as const;
}
