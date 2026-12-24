import type { TalentRecord } from "@dm-display/shared";
import { memo, useCallback } from "react";
import { useCatalog } from "../i18n/useCatalog";
import type { RuleLookup } from "../utils/ruleLookup";
import { pickTalentText, talentSourceLabel } from "../utils/talentDisplay";
import { BADGE } from "./npcBadges";
import { OnlyBadge } from "./OnlyBadge";
import { RuleMarkupText } from "./RuleMarkupText";
import { SafeMarkdown } from "./SafeMarkdown";

export type TalentCardProps = {
  talent: TalentRecord;
  ruleLookup?: RuleLookup;
  /** The go-to target: accent border. */
  highlighted: boolean;
};

const CARD = "rounded-md border border-divider bg-transparent p-4";
const NEUTRAL_BADGE = `${BADGE} bg-neutral-100 text-neutral-800`;
const CUSTOM_BADGE = `${BADGE} border border-accent text-accent`;

export const TalentCard = memo(function TalentCard({
  talent,
  ruleLookup,
  highlighted,
}: TalentCardProps) {
  const { tx, language } = useCatalog();
  const { name, description } = pickTalentText(talent, language);
  const source = talentSourceLabel(talent, tx.npcSheet.officialBooks);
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
        <h3 lang={name.lang} className="text-lg leading-tight font-semibold">
          {name.text}
        </h3>
        <OnlyBadge picks={[name, description]} className={NEUTRAL_BADGE} />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <span className={NEUTRAL_BADGE}>{tx.talents.tierN(talent.tier)}</span>
        <span className={NEUTRAL_BADGE}>
          {tx.activations[talent.activation]}
        </span>
        <span className={NEUTRAL_BADGE}>
          {talent.ranked ? tx.talents.ranked : tx.talents.notRanked}
        </span>
        {source && <span className={NEUTRAL_BADGE}>{source}</span>}
        {talent.isCustom && <span className={CUSTOM_BADGE}>{tx.custom}</span>}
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
