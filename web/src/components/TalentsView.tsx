import type { TalentRecord } from "@dm-display/shared";
import { sortTalents, type TalentLanguage } from "../utils/talentDisplay";
import { TalentCard } from "./TalentCard";

export type TalentsViewProps = {
  talents: TalentRecord[];
  language: TalentLanguage;
  onLanguageChange: (lang: TalentLanguage) => void;
};

const EMPTY_CLS =
  "rounded-lg border border-slate-800 bg-slate-900/50 p-4 text-sm text-slate-400";

export function TalentsView({ talents, language }: TalentsViewProps) {
  const sorted = sortTalents(talents, language);
  return (
    <div className="space-y-4">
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
