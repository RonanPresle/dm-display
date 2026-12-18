import type { TalentRecord } from "@dm-display/shared";
import { memo, useCallback } from "react";
import { useCatalog } from "../i18n/useCatalog";
import type { RuleLookup } from "../utils/ruleLookup";
import { pickTalentText, talentSourceLabel } from "../utils/talentDisplay";
import { OnlyBadge } from "./OnlyBadge";
import { RuleMarkupText } from "./RuleMarkupText";
import { SafeMarkdown } from "./SafeMarkdown";

export type TalentCardProps = {
  talent: TalentRecord;
  ruleLookup?: RuleLookup;
  /** The go-to target: accent border. */
  highlighted: boolean;
};

const CARD =
  "rounded-lg border border-slate-800 bg-slate-900/80 p-4 text-slate-100";
const BADGE =
  "rounded border border-slate-700 bg-slate-800 px-1.5 py-0.5 text-xs font-medium text-slate-200";
const CUSTOM_BADGE =
  "rounded border border-violet-500/40 bg-violet-950/60 px-1.5 py-0.5 text-xs font-medium text-violet-200";
const FALLBACK_BADGE =
  "shrink-0 rounded border border-slate-700/80 bg-slate-800/60 px-1.5 py-0.5 text-xs text-slate-400";

export const TalentCard = memo(function TalentCard({
  talent,
  ruleLookup,
  highlighted,
}: TalentCardProps) {
  const { tx, language } = useCatalog();
  const { name, description } = pickTalentText(talent, language);
  const source = talentSourceLabel(talent.source, tx.npcSheet.officialBooks);
  const renderText = useCallback(
    (t: string) => <RuleMarkupText text={t} ruleLookup={ruleLookup} />,
    [ruleLookup],
  );
  return (
    <article
      className={highlighted ? `${CARD} border-accent shadow-md` : CARD}
      data-highlighted={highlighted}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 lang={name.lang} className="text-base font-semibold text-slate-100">
          {name.text}
        </h3>
        <OnlyBadge picks={[name, description]} className={FALLBACK_BADGE} />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <span className={BADGE}>{tx.talents.tierN(talent.tier)}</span>
        <span className={BADGE}>{tx.activations[talent.activation]}</span>
        <span className={BADGE}>
          {talent.ranked ? tx.talents.ranked : tx.talents.notRanked}
        </span>
        {source && <span className={BADGE}>{source}</span>}
        {talent.isCustom && (
          <span className={CUSTOM_BADGE}>{tx.talents.custom}</span>
        )}
      </div>
      <SafeMarkdown
        content={description.text}
        lang={description.lang}
        className="mt-2"
        renderText={renderText}
      />
    </article>
  );
});
