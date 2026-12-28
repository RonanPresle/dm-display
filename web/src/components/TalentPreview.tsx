import { pickText, type FreeText } from "@dm-display/shared";
import { useCatalog } from "../i18n/useCatalog";
import type { RuleLookup } from "../utils/ruleLookup";
import type { TalentDraft } from "../utils/talentDraft";
import { MarkdownReader } from "./MarkdownReader";
import { useRuleReferences } from "./RuleReference";
import { Tag } from "./ui/Tag";

/** A draft's two fields as the Free text they will be saved as. */
const freeText = (fr: string, en: string): FreeText => ({
  fr: fr.trim() || undefined,
  en: en.trim() || undefined,
});

/** How the draft will read at the table, in the screen Language. */
export function TalentPreview({
  draft,
  ruleLookup,
}: {
  draft: TalentDraft;
  ruleLookup: RuleLookup;
}) {
  const { tx, language } = useCatalog();
  const renderReference = useRuleReferences(ruleLookup);
  const name = pickText(freeText(draft.nameFr, draft.nameEn), language);
  const other = name.lang === "fr" ? draft.nameEn : draft.nameFr;
  const description = pickText(
    freeText(draft.descriptionFr, draft.descriptionEn),
    language,
  );
  return (
    <section
      aria-label={tx.talentEditor.preview}
      className="flex flex-col gap-[7px] rounded-md border border-dashed border-divider px-3 py-2.5"
    >
      <div
        aria-hidden="true"
        className="text-[10px] tracking-[0.1em] text-accent-700 uppercase"
      >
        {tx.talentEditor.preview}
      </div>
      <div className="flex items-baseline gap-2">
        <h3 className="mr-auto font-heading text-xl leading-tight font-semibold">
          {name.text || "—"}
        </h3>
        <span className="text-[11.5px] text-neutral-700 italic">
          {other.trim()}
        </span>
      </div>
      <div className="flex flex-wrap gap-1">
        <Tag variant="accent">{tx.talents.tierN(draft.tier)}</Tag>
        <Tag variant="neutral">{tx.activations[draft.activation]}</Tag>
        <Tag variant="neutral">
          {draft.ranked ? tx.talents.ranked : tx.talents.notRanked}
        </Tag>
        <Tag variant="outline">{tx.custom}</Tag>
      </div>
      <MarkdownReader
        content={description.text}
        lang={description.lang}
        renderReference={renderReference}
        markUnresolved
      />
    </section>
  );
}
