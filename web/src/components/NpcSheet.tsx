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
import { useCatalog } from "../i18n/useCatalog";
import type { Language } from "../utils/language";
import { withNumber } from "../utils/npcDisplay";
import { EMPTY_RULE_LOOKUP, type RuleLookup } from "../utils/ruleLookup";
import { GameText } from "./GameText";
import { MarkdownReader } from "./MarkdownReader";
import { RuleReference, useRuleReferences } from "./RuleReference";

export type NpcSheetProps = {
  npc: Npc;
  ruleLookup?: RuleLookup;
  /** Rank shown for skills that have none: a Minion group's standing − 1. */
  groupRank?: number;
  /** Characteristics three per row (the Scenario's References column). */
  threeColumns?: boolean;
};

const STATS: (keyof Npc["characteristics"])[] = [
  "brawn",
  "agility",
  "intellect",
  "cunning",
  "willpower",
  "presence",
];

/* Canvas npcView: h6 headings, a ruled grid of characteristics, tag chips. */
const H4_BASE =
  "mb-1 font-heading text-[11px] font-(--font-heading-weight) uppercase tracking-[0.08em]";
const H4 = `${H4_BASE} text-neutral-700`;
const GRID =
  "grid gap-px overflow-hidden rounded-md border border-divider bg-divider";
const GRID_FIT = "grid-cols-[repeat(auto-fit,minmax(58px,1fr))]";
const CHIPS = "flex flex-wrap gap-1";
const STACK = "flex flex-col gap-1 text-[13px] leading-normal";
const BOX = "flex flex-col-reverse bg-bg px-px py-1.5 text-center";
const DT =
  "truncate px-0.5 text-[10px] leading-[1.3] tracking-[0.03em] text-neutral-700 uppercase";
const DD = "font-heading text-2xl leading-[1.05] tabular-nums";
const CHIP =
  "inline-flex items-center rounded-[calc(var(--radius-md)*0.75)] bg-neutral-100 px-2 py-0.5 text-xs text-neutral-800";
const NOTES = "rounded-md border border-accent px-3 py-2";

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
const chip = (item: ReactNode, i: number) => (
  <li key={i} className={CHIP}>
    {item}
  </li>
);
/** Equipment on one line, items joined by " · " (canvas npcView). */
const equipmentLine = (rl: RuleLookup) => (items: FreeText[], i: number) => (
  <li key={i}>
    {items.map((item, j) => (
      <Fragment key={j}>
        {j > 0 && " · "}
        {txt(item, rl)}
      </Fragment>
    ))}
  </li>
);
const named = (rl: RuleLookup) => (item: NpcNamedDescription, i: number) => (
  <li key={i}>
    <span className="font-semibold">
      {txt(item.name, rl)}
      {":"}
    </span>{" "}
    <RichText text={item.description} ruleLookup={rl} variant="run-in" />
  </li>
);
/** Rich text of the NPC or its talent, in the chosen Language. */
function RichText(props: {
  text: FreeText;
  ruleLookup: RuleLookup;
  variant: "compact" | "run-in";
  className?: string;
}) {
  const { language } = useCatalog();
  const { text, lang } = pickText(props.text, language);
  const renderReference = useRuleReferences(props.ruleLookup);
  return (
    <MarkdownReader
      content={text}
      lang={lang}
      variant={props.variant}
      className={props.className}
      renderReference={renderReference}
      markUnresolved={false}
    />
  );
}
/** Name and rank as a Reference, then the NPC's note or the talent's text. */
const talent =
  (rl: RuleLookup, language: Language) => (t: NpcTalent, i: number) => {
    const known = rl.getTalent(t.id);
    const display = withNumber(nameOf(known, t.id, language), t.rank);
    return (
      <li key={i}>
        <span className="font-semibold">
          <RuleReference
            type="talents"
            id={t.id}
            display={display}
            lookup={rl}
          />
        </span>
        {t.note !== undefined && (
          <>
            {" "}
            <RichText text={t.note} ruleLookup={rl} variant="run-in" />
          </>
        )}
        {t.note === undefined && known && (
          <RichText
            text={known.description}
            ruleLookup={rl}
            variant="compact"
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
/** "**Name** · skill · Dégâts n · Crit. n · range (qualities)", as on the canvas. */
export function WeaponLine(props: {
  weapon: NpcWeapon;
  ruleLookup: RuleLookup;
}) {
  const { weapon: w, ruleLookup: rl } = props;
  const { tx, language } = useCatalog();
  return (
    <>
      <span className="font-semibold">{txt(w.name, rl)}</span>
      {" · "}
      <RuleReference
        type="skills"
        id={w.skill}
        display={nameOf(rl.getSkill(w.skill), w.skill, language)}
        lookup={rl}
      />
      {` · ${tx.npcSheet.damage(w.damage)}`}
      {w.critical !== undefined && ` · ${tx.npcSheet.critical(w.critical)}`}
      {` · ${tx.ranges[w.range]}`}
      {w.qualities.length > 0 && (
        <>
          {" ("}
          <WeaponQualities qualities={w.qualities} ruleLookup={rl} />
          {")"}
        </>
      )}
    </>
  );
}
const weapon = (rl: RuleLookup) => (w: NpcWeapon, i: number) => (
  <li key={i}>
    <WeaponLine weapon={w} ruleLookup={rl} />
  </li>
);

export function NpcSheet(props: NpcSheetProps) {
  const { npc, ruleLookup = EMPTY_RULE_LOOKUP, groupRank } = props;
  const columns = props.threeColumns ? "grid-cols-3" : GRID_FIT;
  const { tx, language } = useCatalog();
  const t = tx.npcSheet;
  const skills = npc.skills.map((s) => (
    <RuleReference
      key={s.id}
      type="skills"
      id={s.id}
      display={withNumber(
        nameOf(ruleLookup.getSkill(s.id), s.id, language),
        s.rank ?? groupRank,
      )}
      lookup={ruleLookup}
    />
  ));
  const { notes } = npc;
  const hasNotes =
    notes !== undefined && pickText(notes, language).text.trim() !== "";
  return (
    <div className="flex flex-col gap-3 text-sm">
      <dl aria-label={t.characteristics} className={`${GRID} ${columns}`}>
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
      {section(t.weapons, npc.weapons, STACK, weapon(ruleLookup))}
      {section(
        t.equipment,
        npc.equipment.length > 0 ? [npc.equipment] : [],
        STACK,
        equipmentLine(ruleLookup),
      )}
      {notes !== undefined && hasNotes && (
        <section aria-label={t.gmNotes} className={NOTES}>
          <h4 className={`${H4_BASE} mb-0.5 text-accent-700`}>{t.gmNotes}</h4>
          <div className="text-[13px] leading-normal">
            <RichText
              text={notes}
              ruleLookup={ruleLookup}
              variant="run-in"
              className="[&_p]:whitespace-pre-line"
            />
          </div>
        </section>
      )}
    </div>
  );
}
