import type { Npc, NpcNamedDescription, NpcWeapon } from "@dm-display/shared";
import { Fragment, type ReactNode } from "react";
import { EMPTY_RULE_LOOKUP, type RuleLookup } from "../utils/ruleLookup";
import { RuleMarkupText } from "./RuleMarkupText";

export type NpcStatDetailsProps = { npc: Npc; ruleLookup?: RuleLookup };

const STATS: (keyof Npc["characteristics"])[] = [
  "brawn",
  "agility",
  "intellect",
  "cunning",
  "willpower",
  "presence",
];

const H4_BASE = "text-xs font-semibold uppercase tracking-wide";
const H4 = `${H4_BASE} text-slate-400`;
const GRID = "grid grid-cols-3 gap-2 sm:grid-cols-6";
const CHIPS = "mt-1 flex flex-wrap gap-1.5 text-xs text-slate-200";
const STACK = "mt-1 space-y-1 text-xs text-slate-300";
const BOX =
  "rounded-md border border-slate-800 bg-slate-950/70 px-2 py-1.5 text-center";
const DT = "text-[11px] font-medium uppercase tracking-wide text-slate-400";
const DD = "text-base font-semibold text-slate-100";
const CHIP = "rounded bg-slate-800/80 px-2 py-0.5";
const WPN = "rounded border border-slate-800 bg-slate-950/60 px-2.5 py-1.5";
const NOTES =
  "rounded-md border border-amber-500/30 bg-amber-950/30 px-3 py-2 text-xs text-amber-100";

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

const chip = (item: string, i: number) => (
  <li key={`${item}-${i}`} className={CHIP}>
    {item}
  </li>
);
const markupChip = (ruleLookup: RuleLookup) => (item: string, i: number) => (
  <li key={`${item}-${i}`} className={CHIP}>
    <RuleMarkupText text={item} ruleLookup={ruleLookup} />
  </li>
);
const named = (ruleLookup: RuleLookup) => (item: NpcNamedDescription, i: number) => (
  <li key={`${item.name}-${i}`}>
    <span className="font-semibold text-slate-100">
      <RuleMarkupText text={item.name} ruleLookup={ruleLookup} />:
    </span>{" "}
    <RuleMarkupText text={item.description} ruleLookup={ruleLookup} />
  </li>
);
const weapon = (ruleLookup: RuleLookup) => (w: NpcWeapon, i: number) => (
  <li key={`${w.name}-${i}`} className={WPN}>
    <span className="font-semibold text-slate-100">{w.name}</span>
    {` · ${w.skill} · Dmg ${w.damage}`}
    {w.critical !== undefined && ` · Crit ${w.critical}`}
    {` · ${w.range}`}
    {w.qualities.length > 0 && (
      <span className="text-slate-400">
        {" ("}
        {w.qualities.map((q, qi) => (
          <Fragment key={`${q}-${qi}`}>
            {qi > 0 && ", "}
            <RuleMarkupText text={q} ruleLookup={ruleLookup} />
          </Fragment>
        ))}
        {")"}
      </span>
    )}
  </li>
);

export function NpcStatDetails({
  npc,
  ruleLookup = EMPTY_RULE_LOOKUP,
}: NpcStatDetailsProps) {
  const skills = npc.skills.map((s) =>
    s.rank !== undefined ? `${s.name} ${s.rank}` : s.name,
  );
  const notes = npc.notes?.trim();
  return (
    <div className="space-y-3 text-sm text-slate-200">
      <dl aria-label="Characteristics" className={GRID}>
        {STATS.map((key) => (
          <div key={key} className={BOX}>
            <dt className={DT}>{key.charAt(0).toUpperCase() + key.slice(1)}</dt>
            <dd className={DD}>{npc.characteristics[key]}</dd>
          </div>
        ))}
      </dl>
      {section("Skills", skills, CHIPS, chip)}
      {section("Talents", npc.talents, STACK, named(ruleLookup))}
      {section("Abilities", npc.abilities, STACK, named(ruleLookup))}
      {section("Weapons", npc.weapons, STACK, weapon(ruleLookup))}
      {section("Equipment", npc.equipment, CHIPS, markupChip(ruleLookup))}
      {notes && (
        <section aria-label="DM Notes" className={NOTES}>
          <h4 className={`${H4_BASE} text-amber-300`}>DM Notes</h4>
          <p className="mt-1 whitespace-pre-line">
            <RuleMarkupText text={notes} ruleLookup={ruleLookup} />
          </p>
        </section>
      )}
    </div>
  );
}
