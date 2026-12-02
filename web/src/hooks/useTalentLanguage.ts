import { useState } from "react";
import type { TalentLanguage } from "../utils/talentDisplay";

export const TALENT_LANG_STORAGE_KEY = "dm-display.talent-language";

export function useTalentLanguage() {
  const [language, setLanguage] = useState<TalentLanguage>("fr");
  return [language, setLanguage] as const;
}
