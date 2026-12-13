import type { TalentRecord } from "@dm-display/shared";
import { useCallback, useState } from "react";
import { useCatalog } from "../i18n/useCatalog";
import type { RuleLookup } from "../utils/ruleLookup";
import {
  resolveTalentLocale,
  type TalentLanguage,
} from "../utils/talentDisplay";
import { RuleMarkupText } from "./RuleMarkupText";
import { SafeMarkdown } from "./SafeMarkdown";

export type TalentCardProps = {
  talent: TalentRecord;
  globalLanguage: TalentLanguage;
  ruleLookup?: RuleLookup;
};

const CARD =
  "rounded-lg border border-slate-800 bg-slate-900/80 p-4 text-slate-100";
const BADGE =
  "rounded border border-slate-700 bg-slate-800 px-1.5 py-0.5 text-xs font-medium text-slate-200";
const CUSTOM_BADGE =
  "rounded border border-violet-500/40 bg-violet-950/60 px-1.5 py-0.5 text-xs font-medium text-violet-200";
const TOGGLE_BTN =
  "shrink-0 rounded border border-slate-700 bg-slate-800 px-2 py-0.5 text-xs font-semibold text-slate-200 hover:border-amber-400 hover:text-amber-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400";
const FALLBACK_BADGE =
  "shrink-0 rounded border border-slate-700/80 bg-slate-800/60 px-1.5 py-0.5 text-xs text-slate-400";

export function TalentCard({
  talent,
  globalLanguage,
  ruleLookup,
}: TalentCardProps) {
  const { tx } = useCatalog();
  const [override, setOverride] = useState<{
    base: TalentLanguage;
    lang: TalentLanguage;
  } | null>(null);
  if (override && override.base !== globalLanguage) setOverride(null);
  const preferred =
    override?.base === globalLanguage ? override.lang : globalLanguage;
  const { lang, text, isFallback, hasBoth } = resolveTalentLocale(
    talent,
    preferred,
  );
  const other: TalentLanguage = lang === "fr" ? "en" : "fr";
  const otherLabel = other.toUpperCase();
  const renderText = useCallback(
    (t: string) => <RuleMarkupText text={t} ruleLookup={ruleLookup} />,
    [ruleLookup],
  );
  return (
    <article className={CARD}>
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-base font-semibold text-slate-100">{text.name}</h3>
        {hasBoth ? (
          <button
            type="button"
            title={tx.talents.switchTo(otherLabel)}
            onClick={() => setOverride({ base: globalLanguage, lang: other })}
            className={TOGGLE_BTN}
          >
            {otherLabel}
          </button>
        ) : isFallback ? (
          <span className={FALLBACK_BADGE}>
            {tx.freeText.only(lang.toUpperCase())}
          </span>
        ) : null}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <span className={BADGE}>{tx.talents.tierN(talent.tier)}</span>
        <span className={BADGE}>{tx.activations[talent.activation]}</span>
        <span className={BADGE}>
          {talent.ranked ? tx.talents.ranked : tx.talents.notRanked}
        </span>
        {talent.source && <span className={BADGE}>{talent.source}</span>}
        {talent.isCustom && (
          <span className={CUSTOM_BADGE}>{tx.talents.custom}</span>
        )}
      </div>
      <SafeMarkdown
        content={text.description}
        className="mt-2"
        renderText={renderText}
      />
    </article>
  );
}
