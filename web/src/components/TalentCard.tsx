import type { TalentRecord } from "@dm-display/shared";
import { Copy, Pencil } from "lucide-react";
import { memo } from "react";
import { useCatalog } from "../i18n/useCatalog";
import { EMPTY_RULE_LOOKUP, type RuleLookup } from "../utils/ruleLookup";
import { pickTalentText, talentSourceLabel } from "../utils/talentDisplay";
import { BADGE } from "./npcBadges";
import { OnlyBadge } from "./OnlyBadge";
import { MarkdownReader } from "./MarkdownReader";
import { useRuleReferences } from "./RuleReference";
import { Button } from "./ui/Button";

export type TalentCardProps = {
  talent: TalentRecord;
  ruleLookup?: RuleLookup;
  /** The go-to target: accent border. */
  highlighted: boolean;
  /** Opens the editor; only a Custom talent offers it. */
  onEdit: (id: string) => void;
  /** Opens a create editor prefilled from this talent. */
  onDuplicate: (talent: TalentRecord) => void;
};

const CARD = "rounded-md border border-divider bg-transparent p-4";
const NEUTRAL_BADGE = `${BADGE} bg-neutral-100 text-neutral-800`;
const CUSTOM_BADGE = `${BADGE} border border-accent text-accent`;

export const TalentCard = memo(function TalentCard({
  talent,
  ruleLookup = EMPTY_RULE_LOOKUP,
  highlighted,
  onEdit,
  onDuplicate,
}: TalentCardProps) {
  const { tx, language } = useCatalog();
  const { name, description } = pickTalentText(talent, language);
  const source = talentSourceLabel(talent, tx.npcSheet.officialBooks);
  const renderReference = useRuleReferences(ruleLookup);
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
      <MarkdownReader
        content={description.text}
        lang={description.lang}
        className="mt-2"
        renderReference={renderReference}
        markUnresolved={false}
      />
      <div className="mt-2 flex justify-end gap-1.5">
        {talent.isCustom && (
          <Button
            variant="icon"
            icon={Pencil}
            aria-label={tx.talentEditor.editOf(name.text)}
            title={tx.talentEditor.editOf(name.text)}
            onClick={() => onEdit(talent.id)}
            className="size-7"
          />
        )}
        <Button
          variant="icon"
          icon={Copy}
          aria-label={tx.talentEditor.duplicateOf(name.text)}
          title={tx.talentEditor.duplicateOf(name.text)}
          onClick={() => onDuplicate(talent)}
          className="size-7"
        />
      </div>
    </article>
  );
});
