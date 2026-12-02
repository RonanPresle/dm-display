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
const BTN = "rounded-md px-3 py-1 text-sm font-medium";

export function TalentsView(p: TalentsViewProps) {
  const sorted = sortTalents(p.talents, p.language);
  return (
    <div className="space-y-4">
      <fieldset
        aria-label="Talent language"
        className="inline-flex gap-1 rounded-lg bg-slate-900 p-1"
      >
        {LANGS.map(([code, label]) => (
          <button
            key={code}
            type="button"
            aria-pressed={p.language === code}
            onClick={() => p.onLanguageChange(code)}
            className={`${BTN} ${p.language === code ? "bg-slate-800 text-amber-300" : "text-slate-400 hover:text-slate-100"}`}
          >
            {label}
          </button>
        ))}
      </fieldset>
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
              <TalentCard key={t.id} talent={t} globalLanguage={p.language} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
