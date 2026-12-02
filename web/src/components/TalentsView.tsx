import type { TalentRecord } from "@dm-display/shared";
import { sortTalents, type TalentLanguage } from "../utils/talentDisplay";
import { TalentCard } from "./TalentCard";

export type TalentsViewProps = {
  talents: TalentRecord[];
  language: TalentLanguage;
  onLanguageChange: (lang: TalentLanguage) => void;
};

const LANGS: readonly [TalentLanguage, string][] = [
  ["fr", "FR"],
  ["en", "EN"],
];

const EMPTY_CLS =
  "rounded-lg border border-slate-800 bg-slate-900/50 p-4 text-sm text-slate-400";
const LANG_BTN = "rounded-md px-3 py-1 text-sm font-medium";

export function TalentsView({
  talents,
  language,
  onLanguageChange,
}: TalentsViewProps) {
  const sorted = sortTalents(talents, language);
  return (
    <div className="space-y-4">
      <div
        role="group"
        aria-label="Talent language"
        className="inline-flex gap-1 rounded-lg bg-slate-900 p-1"
      >
        {LANGS.map(([code, label]) => (
          <button
            key={code}
            type="button"
            aria-pressed={language === code}
            onClick={() => onLanguageChange(code)}
            className={`${LANG_BTN} ${language === code ? "bg-slate-800 text-amber-300" : "text-slate-400 hover:text-slate-100"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {sorted.length === 0 ? (
        <p className={EMPTY_CLS}>
          No talents found in DATA_DIR/talents. Add a .json file and click
          Refresh.
        </p>
      ) : (
        <>
          <p className="text-sm text-slate-300">{`${sorted.length} talents`}</p>
          <div className="grid items-start gap-4 md:grid-cols-2">
            {sorted.map((t) => (
              <TalentCard key={t.id} talent={t} globalLanguage={language} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
