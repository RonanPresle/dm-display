import {
  pickText,
  type CriticalInjury,
  type CriticalInjurySeverity,
} from "@dm-display/shared";
import { useState } from "react";
import { useCatalog } from "../i18n/useCatalog";
import { useToast } from "../hooks/useToast";
import type { CombatantCrit } from "../utils/combatState";
import { critForTotal, parseCritTotal } from "../utils/criticalInjuries";
import { EMPTY_RULE_LOOKUP, type RuleLookup } from "../utils/ruleLookup";
import { GameText } from "./GameText";

export type CombatantCritsProps = {
  /** Display title of the Combatant, named by the Toast. */
  title: string;
  crits: CombatantCrit[];
  /** The Critical injury table; empty when missing or invalid. */
  table?: readonly CriticalInjury[];
  ruleLookup?: RuleLookup;
  /** A Minion group: Critique drops one member, no table or list. */
  minion?: boolean;
  /** A nemesis over its threshold: Critique is highlighted. */
  due?: boolean;
  onAdd: (total: number) => void;
  onMinion?: () => void;
  onHeal: (critId: string) => void;
};

const NO_TABLE: readonly CriticalInjury[] = [];
const DUE =
  "rounded border border-accent bg-accent/15 px-2 py-0.5 text-xs font-semibold text-accent hover:bg-accent/25";
const BTN =
  "rounded border border-slate-700 px-2 py-0.5 text-xs text-slate-300 hover:border-slate-500 hover:text-slate-100 disabled:cursor-not-allowed disabled:opacity-50";

function UnknownCritRow(props: { total: number; onHeal: () => void }) {
  const { tx } = useCatalog();
  const name = tx.combat.crit.unknown(props.total);
  return (
    <li className="flex items-start justify-between gap-2 rounded border border-rose-900/60 bg-rose-950/20 p-2 text-xs">
      <p className="min-w-0 font-semibold text-rose-200">{name}</p>
      <button
        type="button"
        aria-label={tx.combat.crit.healNamed(name)}
        onClick={props.onHeal}
        className={`${BTN} shrink-0`}
      >
        {`${tx.combat.crit.heal} ✕`}
      </button>
    </li>
  );
}

function CritRow(props: {
  entry: CriticalInjury;
  ruleLookup: RuleLookup;
  onHeal: () => void;
}) {
  const { tx, language } = useCatalog();
  const { entry } = props;
  const name = pickText(entry.name, language).text;
  const severity: CriticalInjurySeverity | undefined = entry.severity;
  return (
    <li className="flex items-start justify-between gap-2 rounded border border-rose-900/60 bg-rose-950/20 p-2 text-xs">
      <div className="min-w-0 space-y-0.5">
        <p className="font-semibold text-rose-200">
          <GameText text={entry.name} ruleLookup={props.ruleLookup} />
          {severity && (
            <span className="ml-2 font-normal text-slate-400">
              {tx.combat.crit.severity[severity]}
            </span>
          )}
        </p>
        <p className="text-slate-300">
          <GameText text={entry.description} ruleLookup={props.ruleLookup} />
        </p>
      </div>
      <button
        type="button"
        aria-label={tx.combat.crit.healNamed(name)}
        onClick={props.onHeal}
        className={`${BTN} shrink-0`}
      >
        {`${tx.combat.crit.heal} ✕`}
      </button>
    </li>
  );
}

function CritForm(props: {
  unhealed: number;
  onSubmit: (total: number) => void;
}) {
  const { tx } = useCatalog();
  const [value, setValue] = useState("");
  const total = parseCritTotal(value);
  const submit = () => {
    if (total === null) return;
    props.onSubmit(total);
    setValue("");
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="space-y-1"
    >
      <div className="flex items-center gap-2">
        <input
          type="text"
          inputMode="numeric"
          aria-label={tx.combat.crit.total}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="w-20 rounded border border-slate-700 bg-transparent px-2 py-0.5 text-sm"
        />
        <button type="submit" disabled={total === null} className={BTN}>
          {tx.combat.crit.add}
        </button>
      </div>
      <p className="text-[11px] text-slate-400">
        {tx.combat.crit.hint(props.unhealed)}
      </p>
    </form>
  );
}

export function CombatantCrits({
  title,
  crits,
  table = NO_TABLE,
  ruleLookup = EMPTY_RULE_LOOKUP,
  minion = false,
  due = false,
  onAdd,
  onMinion,
  onHeal,
}: CombatantCritsProps) {
  const { tx, language } = useCatalog();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const disabled = !minion && table.length === 0;
  const add = (total: number) => {
    const entry = critForTotal(table, total);
    if (!entry) return;
    onAdd(total);
    toast(tx.combat.crit.added(pickText(entry.name, language).text, title));
    setOpen(false);
  };
  const dropMinion = () => {
    onMinion?.();
    toast(tx.combat.crit.minionDropped(title));
  };
  return (
    <div className="space-y-2">
      <button
        type="button"
        disabled={disabled}
        title={disabled ? tx.combat.crit.noTable : undefined}
        aria-expanded={minion ? undefined : open}
        onClick={minion ? dropMinion : () => setOpen((o) => !o)}
        className={due ? DUE : BTN}
      >
        {due ? tx.combat.crit.due : tx.combat.crit.button}
      </button>
      {open && !disabled && <CritForm unhealed={crits.length} onSubmit={add} />}
      {crits.length > 0 && (
        <ul aria-label={tx.combat.crit.list} className="space-y-1">
          {crits.map((crit) => {
            const entry = critForTotal(table, crit.total);
            return entry ? (
              <CritRow
                key={crit.id}
                entry={entry}
                ruleLookup={ruleLookup}
                onHeal={() => onHeal(crit.id)}
              />
            ) : (
              <UnknownCritRow
                key={crit.id}
                total={crit.total}
                onHeal={() => onHeal(crit.id)}
              />
            );
          })}
        </ul>
      )}
    </div>
  );
}
