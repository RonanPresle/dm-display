import type { TalentRecord } from "@dm-display/shared";
import {
  ACTIVATION_LABELS,
  resolveTalentLocale,
  type TalentLanguage,
} from "../utils/talentDisplay";

export type TalentCardProps = {
  talent: TalentRecord;
  globalLanguage: TalentLanguage;
};

const CARD =
  "rounded-lg border border-slate-800 bg-slate-900/80 p-4 text-slate-100";
const BADGE =
  "rounded border border-slate-700 bg-slate-800 px-1.5 py-0.5 text-xs font-medium text-slate-200";

export function TalentCard({ talent, globalLanguage }: TalentCardProps) {
  const { text } = resolveTalentLocale(talent, globalLanguage);
  return (
    <article className={CARD}>
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-base font-semibold text-slate-100">{text.name}</h3>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <span className={BADGE}>{`Tier ${talent.tier}`}</span>
        <span className={BADGE}>{ACTIVATION_LABELS[talent.activation]}</span>
        <span className={BADGE}>
          {talent.ranked ? "Ranked: Yes" : "Ranked: No"}
        </span>
        {talent.source && <span className={BADGE}>{talent.source}</span>}
      </div>
      <p className="mt-2 whitespace-pre-line text-sm text-slate-300">
        {text.description}
      </p>
    </article>
  );
}
