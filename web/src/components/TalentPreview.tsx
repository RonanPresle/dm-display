import { useCatalog } from "../i18n/useCatalog";
import type { RuleLookup } from "../utils/ruleLookup";
import type { TalentDraft } from "../utils/talentDraft";
import { MarkdownReader } from "./MarkdownReader";
import { useRuleReferences } from "./RuleReference";
import { Tag } from "./ui/Tag";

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
  const inEnglish = language === "en";
  const name = (inEnglish && draft.nameEn.trim()) || draft.nameFr.trim();
  const other = name === draft.nameFr.trim() ? draft.nameEn : draft.nameFr;
  const english = inEnglish && draft.descriptionEn.trim() !== "";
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
          {name || "—"}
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
        content={english ? draft.descriptionEn : draft.descriptionFr}
        lang={english ? "en" : "fr"}
        renderReference={renderReference}
        markUnresolved
      />
    </section>
  );
}
