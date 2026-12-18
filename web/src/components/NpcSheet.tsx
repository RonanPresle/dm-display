import {
  pickText,
  type FreeText,
  type Npc,
  type NpcNamedDescription,
  type NpcTalent,
  type NpcWeaponQuality,
  type NpcWeapon,
} from "@dm-display/shared";
import { Fragment, type ReactNode } from "react";
import type { Catalog } from "../i18n/catalog";
import { useCatalog } from "../i18n/useCatalog";
import type { Language } from "../utils/language";
import { withNumber } from "../utils/npcDisplay";
import { EMPTY_RULE_LOOKUP, type RuleLookup } from "../utils/ruleLookup";
import { GameText } from "./GameText";
import { RuleMarkupText, RuleReference } from "./RuleMarkupText";
import { SafeMarkdown } from "./SafeMarkdown";

export type NpcSheetProps = {
  npc: Npc;
  ruleLookup?: RuleLookup;
  /** Rank shown for skills that have none: a Minion group's standing − 1. */
  groupRank?: number;
};

const STATS: (keyof Npc["characteristics"])[] = [
  "brawn",
  "agility",
  "intellect",
  "cunning",
  "willpower",
  "presence",
];

// Light colours come from the theme tokens; `dark:` keeps the sheet's slate
// look. NPC page and Combat panels are dark panels in every theme and mark
// themselves `data-theme="dark"`, so the sheet reads the same there.
const H4_BASE = "text-xs font-semibold uppercase tracking-wide";
const H4 = `${H4_BASE} text-neutral-700 dark:text-slate-400`;
const GRID = "grid grid-cols-3 gap-2 @md:grid-cols-6";
const CHIPS =
  "mt-1 flex flex-wrap gap-1.5 text-xs text-text dark:text-slate-200";
const STACK = "mt-1 space-y-1 text-xs text-neutral-800 dark:text-slate-300";
const BOX =
  "rounded-md border border-divider bg-bg px-2 py-1.5 text-center dark:border-slate-800 dark:bg-slate-950/70";
const DT =
  "text-[11px] font-medium uppercase tracking-wide text-neutral-700 dark:text-slate-400";
const DD = "text-base font-semibold text-text dark:text-slate-100";
const CHIP = "rounded bg-neutral-100 px-2 py-0.5 dark:bg-slate-800/80";
const STRONG = "font-semibold text-text dark:text-slate-100";
const WPN =
  "rounded border border-divider bg-bg px-2.5 py-1.5 dark:border-slate-800 dark:bg-slate-950/60";
const NOTES =
  "rounded-md border border-accent-300 bg-accent-100 px-3 py-2 text-xs text-accent-900 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-100";

function section<T>(
  title: string,
  items: T[],
  cls: string,
  render: (item: T, i: number) => ReactNode,
) {
  if (items.length === 0) return null;
  return (
    <section aria-label={title}>
      <h4 className={H4}>{title}</h4>
      <ul className={cls}>{items.map(render)}</ul>
    </section>
  );
}

const txt = (text: FreeText, rl: RuleLookup) => (
  <GameText text={text} ruleLookup={rl} />
);
const nameOf = (
  entry: { name: FreeText } | undefined,
  fallback: string,
  language: Language,
) => (entry ? pickText(entry.name, language).text : fallback);
const chip = (item: string, i: number) => (
  <li key={`${item}-${i}`} className={CHIP}>
    {item}
  </li>
);
const markupChip = (rl: RuleLookup) => (item: FreeText, i: number) => (
  <li key={i} className={CHIP}>
    {txt(item, rl)}
  </li>
);
const named = (rl: RuleLookup) => (item: NpcNamedDescription, i: number) => (
  <li key={i}>
    <span className={STRONG}>
      {txt(item.name, rl)}
      {":"}
    </span>{" "}
    {txt(item.description, rl)}
  </li>
);
/** Name and rank as a Reference, then the NPC's note or the talent's text. */
const talent =
  (rl: RuleLookup, language: Language) => (t: NpcTalent, i: number) => {
    const known = rl.getTalent(t.id);
    const display = withNumber(nameOf(known, t.id, language), t.rank);
    const own = known && pickText(known.description, language);
    return (
      <li key={i}>
        <span className={STRONG}>
          <RuleReference
            type="talents"
            id={t.id}
            display={display}
            lookup={rl}
          />
        </span>
        {t.note !== undefined && <> {txt(t.note, rl)}</>}
        {t.note === undefined && own && (
          <SafeMarkdown
            content={own.text}
            lang={own.lang}
            renderText={(text) => (
              <RuleMarkupText text={text} ruleLookup={rl} />
            )}
          />
        )}
      </li>
    );
  };
/** A weapon's qualities as comma-separated rule References. */
export function WeaponQualities(props: {
  qualities: NpcWeaponQuality[];
  ruleLookup: RuleLookup;
}) {
  const { language } = useCatalog();
  return props.qualities.map((q, qi) => (
    <Fragment key={qi}>
      {qi > 0 && ", "}
      <RuleReference
        type="qualities"
        id={q.id}
        display={withNumber(
          nameOf(
            props.ruleLookup.get("qualities", q.id)?.entry,
            q.id,
            language,
          ),
          q.rating,
        )}
        lookup={props.ruleLookup}
      />
    </Fragment>
  ));
}
const weapon =
  (rl: RuleLookup, tx: Catalog, language: Language) =>
  (w: NpcWeapon, i: number) => (
    <li key={i} className={WPN}>
      <span className={STRONG}>{txt(w.name, rl)}</span>
      {` · ${nameOf(rl.getSkill(w.skill), w.skill, language)}`}
      {` · ${tx.npcSheet.damage(w.damage)}`}
      {w.critical !== undefined && ` · ${tx.npcSheet.critical(w.critical)}`}
      {` · ${tx.ranges[w.range]}`}
      {w.qualities.length > 0 && (
        <span className="text-neutral-700 dark:text-slate-400">
          {" ("}
          <WeaponQualities qualities={w.qualities} ruleLookup={rl} />
          {")"}
        </span>
      )}
    </li>
  );

export function NpcSheet(props: NpcSheetProps) {
  const { npc, ruleLookup = EMPTY_RULE_LOOKUP, groupRank } = props;
  const { tx, language } = useCatalog();
  const t = tx.npcSheet;
  const skills = npc.skills.map((s) =>
    withNumber(
      nameOf(ruleLookup.getSkill(s.id), s.id, language),
      s.rank ?? groupRank,
    ),
  );
  const { notes } = npc;
  const hasNotes =
    notes !== undefined && pickText(notes, language).text.trim() !== "";
  return (
    <div className="@container space-y-3 text-sm text-text dark:text-slate-200">
      <dl aria-label={t.characteristics} className={GRID}>
        {STATS.map((key) => (
          <div key={key} className={BOX}>
            <dt className={DT}>{t.characteristicNames[key]}</dt>
            <dd className={DD}>{npc.characteristics[key]}</dd>
          </div>
        ))}
      </dl>
      {section(t.skills, skills, CHIPS, chip)}
      {section(t.talents, npc.talents, STACK, talent(ruleLookup, language))}
      {section(t.abilities, npc.abilities, STACK, named(ruleLookup))}
      {section(t.weapons, npc.weapons, STACK, weapon(ruleLookup, tx, language))}
      {section(t.equipment, npc.equipment, CHIPS, markupChip(ruleLookup))}
      {notes !== undefined && hasNotes && (
        <section aria-label={t.gmNotes} className={NOTES}>
          <h4 className={`${H4_BASE} text-accent-700 dark:text-amber-300`}>
            {t.gmNotes}
          </h4>
          <p className="mt-1 whitespace-pre-line">{txt(notes, ruleLookup)}</p>
        </section>
      )}
    </div>
  );
}
