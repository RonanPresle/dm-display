import type { TalentRecord } from "@dm-display/shared";
import type { TalentLanguage } from "../utils/talentDisplay";

export type TalentsViewProps = {
  talents: TalentRecord[];
  language: TalentLanguage;
  onLanguageChange: (lang: TalentLanguage) => void;
};

const EMPTY_CLS =
  "rounded-lg border border-slate-800 bg-slate-900/50 p-4 text-sm text-slate-400";

export function TalentsView({ talents }: TalentsViewProps) {
  if (talents.length === 0) {
    return (
      <div className="space-y-4">
        <p className={EMPTY_CLS}>
          No talents found in DATA_DIR/talents. Add a .json file and click
          Refresh.
        </p>
      </div>
    );
  }
  return null;
}
