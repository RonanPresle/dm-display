import {
  pickText,
  type CriticalInjury,
  type CriticalInjurySeverity,
} from "@dm-display/shared";
import { Dices, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useCatalog } from "../i18n/useCatalog";
import { useToast } from "../hooks/useToast";
import type { CombatDispatch } from "../utils/combat";
import type { Combatant } from "../utils/combatState";
import { critForTotal, parseCritTotal } from "../utils/criticalInjuries";
import { EMPTY_RULE_LOOKUP, type RuleLookup } from "../utils/ruleLookup";
import { GameText } from "./GameText";
import { Button } from "./ui/Button";

export type CombatantCritsProps = {
  /** Its Critical injuries; a Minion group's Critique drops one member instead. */
  combatant: Combatant;
  /** Display title of the Combatant, named by the Toast. */
  title: string;
  /** The Critical injury table; empty when missing or invalid. */
  table?: readonly CriticalInjury[];
  ruleLookup?: RuleLookup;
  /** A nemesis over its threshold: Critique is highlighted. */
  due?: boolean;
  dispatch: CombatDispatch;
  /** Drawn before the Critique button, on its row (the Conditions). */
  leading?: ReactNode;
};

const NO_TABLE: readonly CriticalInjury[] = [];
const ROW =
  "grid grid-cols-[36px_1fr_auto_18px] items-baseline gap-2 py-[3px] text-[12.5px]";
const HEAL =
  "flex cursor-pointer border-0 bg-transparent p-0 text-neutral-600 hover:text-text";

/** One Critical injury: total, name — effect, severity, and Soigner (×). */
function CritRow(props: {
  total: number;
  name: string;
  effect?: ReactNode;
  severity?: string;
  onHeal: () => void;
}) {
  const { tx } = useCatalog();
  return (
    <li className={ROW}>
      <span className="font-heading text-base text-accent-700 tabular-nums">
        {props.total}
      </span>
      <span className="min-w-0">
        <strong className="font-semibold">{props.name}</strong>
        {props.effect && (
          <span className="text-neutral-700">
            {" — "}
            {props.effect}
          </span>
        )}
      </span>
      <span className="text-[11px] whitespace-nowrap text-neutral-700">
        {props.severity ?? "—"}
      </span>
      <button
        type="button"
        aria-label={tx.combat.crit.healNamed(props.name)}
        title={tx.combat.crit.heal}
        onClick={props.onHeal}
        className={HEAL}
      >
        <X aria-hidden="true" size={12} strokeWidth={1.5} />
      </button>
    </li>
  );
}

function KnownCrit(props: {
  total: number;
  entry: CriticalInjury;
  ruleLookup: RuleLookup;
  onHeal: () => void;
}) {
  const { tx, language } = useCatalog();
  const { entry } = props;
  const severity: CriticalInjurySeverity | undefined = entry.severity;
  return (
    <CritRow
      total={props.total}
      name={pickText(entry.name, language).text}
      effect={
        <GameText text={entry.description} ruleLookup={props.ruleLookup} />
      }
      severity={severity && tx.combat.crit.severity[severity]}
      onHeal={props.onHeal}
    />
  );
}

function CritForm(props: {
  unhealed: number;
  onSubmit: (total: number) => void;
  onCancel: () => void;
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
      className="m-0 flex flex-wrap items-center gap-1.5"
    >
      <input
        type="text"
        inputMode="numeric"
        aria-label={tx.combat.crit.total}
        placeholder={tx.combat.crit.placeholder}
        // oxlint-disable-next-line jsx-a11y/no-autofocus -- opened by an explicit click
        autoFocus
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") props.onCancel();
        }}
        className="w-[84px] rounded-sm border border-divider bg-bg px-1.5 py-[3px] text-[13px] text-text tabular-nums"
      />
      <Button
        type="submit"
        variant="secondary"
        disabled={total === null}
        className="px-[9px] py-[3px] text-[12.5px]"
      >
        {tx.combat.crit.add}
      </Button>
      <span className="text-[11.5px] text-neutral-700">
        {tx.combat.crit.hint(props.unhealed)}
      </span>
    </form>
  );
}

export function CombatantCrits({
  combatant,
  title,
  table = NO_TABLE,
  ruleLookup = EMPTY_RULE_LOOKUP,
  due = false,
  dispatch,
  leading,
}: CombatantCritsProps) {
  const { tx, language } = useCatalog();
  const { id, crits } = combatant;
  const minion = combatant.type === "minion";
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const disabled = !minion && table.length === 0;
  const add = (total: number) => {
    const entry = critForTotal(table, total);
    if (!entry) return;
    dispatch({ type: "addCrit", id, total });
    toast(tx.combat.crit.added(pickText(entry.name, language).text, title));
    setOpen(false);
  };
  const dropMinion = () => {
    dispatch({ type: "dropMinion", id });
    toast(tx.combat.crit.minionDropped(title));
  };
  return (
    <>
      <div className="flex flex-wrap items-center gap-[5px]">
        {leading}
        <span className="flex-1" />
        {due && (
          <span aria-hidden="true" className="text-[11.5px] text-accent-800">
            {tx.combat.crit.due}
          </span>
        )}
        <Button
          variant={due ? "primary" : "ghost"}
          disabled={disabled}
          title={disabled ? tx.combat.crit.noTable : undefined}
          aria-label={due ? tx.combat.crit.due : undefined}
          aria-expanded={minion ? undefined : open}
          onClick={minion ? dropMinion : () => setOpen((o) => !o)}
          className="px-1.5 py-0.5 text-[12.5px]"
        >
          <Dices aria-hidden="true" size={14} strokeWidth={1.5} />
          {tx.combat.crit.button}
        </Button>
      </div>
      {open && !disabled && (
        <CritForm
          unhealed={crits.length}
          onSubmit={add}
          onCancel={() => setOpen(false)}
        />
      )}
      {crits.length > 0 && (
        <ul
          aria-label={tx.combat.crit.list}
          className="m-0 flex flex-col border-t border-divider p-0 pt-1"
        >
          {crits.map((crit) => {
            const entry = critForTotal(table, crit.total);
            const heal = () =>
              dispatch({ type: "healCrit", id, critId: crit.id });
            return entry ? (
              <KnownCrit
                key={crit.id}
                total={crit.total}
                entry={entry}
                ruleLookup={ruleLookup}
                onHeal={heal}
              />
            ) : (
              <CritRow
                key={crit.id}
                total={crit.total}
                name={tx.combat.crit.unknown(crit.total)}
                onHeal={heal}
              />
            );
          })}
        </ul>
      )}
    </>
  );
}
