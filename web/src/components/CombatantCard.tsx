import {
  pickText,
  type CriticalInjury,
  type NpcRecord,
  type RuleEntry,
} from "@dm-display/shared";
import { useState } from "react";
import { useCatalog } from "../i18n/useCatalog";
import {
  COMBATANT_COLORS,
  combatantTitle,
  isCombatantIncapacitated,
  isCritDue,
  pooledWoundThreshold,
  standingMembers,
  type Combatant,
  type CombatantColor,
} from "../utils/combatState";
import { EMPTY_RULE_LOOKUP, type RuleLookup } from "../utils/ruleLookup";
import { CombatantCrits } from "./CombatantCrits";
import { StatTracker } from "./CombatantTracker";
import { GameText } from "./GameText";
import { RuleReference } from "./RuleMarkupText";
import { Select } from "./ui/Select";
import { BADGE, TYPE_BADGE } from "./npcBadges";
import { NpcShortStats } from "./NpcStatsLine";
import { WeaponQualities } from "./NpcSheet";

export type CombatantCardProps = {
  combatant: Combatant;
  /** The live NPC, for quick stats and weapons; absent when it is no longer loaded. */
  npc?: NpcRecord;
  ruleLookup?: RuleLookup;
  /** The Critical injury table; empty when missing or invalid. */
  criticalInjuries?: readonly CriticalInjury[];
  selected?: boolean;
  /** Has a slot this Round: dims the card and ticks the Token. */
  acted?: boolean;
  /** Set when the Combatant can fill the current NPC slot (shows "Joue"). */
  onPlay?: () => void;
  onSelect?: () => void;
  onWoundsChange: (wounds: number) => void;
  onStrainChange: (strain: number) => void;
  onColorChange: (color: CombatantColor | null) => void;
  /** Every entry of the states rule file, offered by "+ État". */
  states?: readonly RuleEntry[];
  onConditionAdd: (condition: string) => void;
  onConditionRemove: (condition: string) => void;
  onRemove: () => void;
  onCritAdd: (total: number) => void;
  onMinionCrit: () => void;
  onCritHeal: (critId: string) => void;
};

const COLOR_SWATCHES: Record<CombatantColor, string> = {
  orange: "bg-orange-500",
  purple: "bg-purple-500",
  green: "bg-green-500",
  yellow: "bg-yellow-400",
  pink: "bg-pink-500",
  white: "bg-slate-100",
  blue: "bg-blue-500",
  brown: "bg-amber-800",
};

const ACTIVE_RING = "ring-2 ring-slate-200 ring-offset-1 ring-offset-slate-900";

function CombatantWeapons(props: { npc: NpcRecord; ruleLookup: RuleLookup }) {
  const { npc, ruleLookup } = props;
  const { tx } = useCatalog();
  if (npc.weapons.length === 0) return null;
  return (
    <ul aria-label={tx.npcSheet.weapons} className="space-y-0.5 text-xs">
      {npc.weapons.map((w, i) => (
        <li key={i} className="text-slate-300">
          <span className="font-semibold text-slate-100">
            <GameText text={w.name} ruleLookup={ruleLookup} />
          </span>
          {` · ${tx.npcSheet.damage(w.damage)}`}
          {w.qualities.length > 0 && (
            <span className="text-slate-400">
              {" ("}
              <WeaponQualities
                qualities={w.qualities}
                ruleLookup={ruleLookup}
              />
              {")"}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

type ConditionsProps = {
  conditions: readonly string[];
  states?: readonly RuleEntry[];
  ruleLookup: RuleLookup;
  onAdd: (condition: string) => void;
  onRemove: (condition: string) => void;
};

function Conditions({ states = [], ...p }: ConditionsProps) {
  const { tx, language } = useCatalog();
  const nameOf = (id: string) => {
    const entry = states.find((s) => s.id === id);
    return entry ? pickText(entry.name, language).text : id;
  };
  const options = [
    { value: "", label: tx.combat.addCondition },
    ...states
      .filter((s) => !p.conditions.includes(s.id))
      .map((s) => ({ value: s.id, label: nameOf(s.id) })),
  ];
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-xs">
      <ul aria-label={tx.combat.conditions} className="contents">
        {p.conditions.map((id) => (
          <li
            key={id}
            className="inline-flex items-center gap-1 rounded bg-slate-800 px-1.5 py-0.5"
          >
            <RuleReference type="states" id={id} lookup={p.ruleLookup} />
            <button
              type="button"
              aria-label={tx.combat.removeCondition(nameOf(id))}
              onClick={() => p.onRemove(id)}
              className="text-slate-400 hover:text-rose-300"
            >
              {"×"}
            </button>
          </li>
        ))}
      </ul>
      <Select
        label={tx.combat.addCondition}
        hideLabel
        value=""
        options={options}
        onChange={(value) => value && p.onAdd(value)}
      />
    </div>
  );
}

function GroupStanding({ combatant }: { combatant: Combatant }) {
  const { tx } = useCatalog();
  if (combatant.type !== "minion") return null;
  return (
    <span className="shrink-0 text-xs text-slate-300">
      {tx.combat.groupStanding(standingMembers(combatant), combatant.members)}
    </span>
  );
}

function CombatantSummary(props: {
  type: Combatant["type"];
  npc?: NpcRecord;
  ruleLookup: RuleLookup;
}) {
  const { tx } = useCatalog();
  const { npc } = props;
  return (
    <>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className={`${BADGE} ${TYPE_BADGE[props.type]}`}>
          {tx.adversaryTypes[props.type]}
        </span>
        {npc && <NpcShortStats npc={npc} />}
      </div>
      {npc && <CombatantWeapons npc={npc} ruleLookup={props.ruleLookup} />}
    </>
  );
}

function cardClasses(state: {
  incapacitated: boolean;
  acted: boolean;
  selected: boolean;
}): string {
  const tone = state.incapacitated
    ? "border-rose-700/70 bg-rose-950/20 opacity-80"
    : `border-slate-800 bg-slate-900/80${state.acted ? " opacity-60" : ""}`;
  return state.selected ? `${tone} ring-2 ring-amber-400/70` : tone;
}

function TokenDisc(props: {
  combatant: Combatant;
  acted: boolean;
  open: boolean;
  onToggle: () => void;
}) {
  const { tx } = useCatalog();
  const { combatant } = props;
  return (
    <button
      type="button"
      aria-label={tx.combat.tokenButton(combatant.token)}
      aria-expanded={props.open}
      onClick={props.onToggle}
      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${combatant.color ? `${COLOR_SWATCHES[combatant.color]} text-slate-900` : "border border-dashed border-slate-400 text-slate-300"}`}
    >
      {combatant.token}
      {props.acted && <span aria-label={tx.combat.acted}>{"✓"}</span>}
    </button>
  );
}

function PlayButton(props: { title: string; onPlay: () => void }) {
  const { tx } = useCatalog();
  return (
    <button
      type="button"
      aria-label={tx.combat.playNamed(props.title)}
      onClick={props.onPlay}
      className="rounded border border-amber-500/70 px-2 py-0.5 text-xs text-amber-200 hover:bg-amber-500/10"
    >
      {"▶ "}
      {tx.combat.play}
    </button>
  );
}

export function CombatantCard({
  combatant,
  npc,
  ruleLookup = EMPTY_RULE_LOOKUP,
  criticalInjuries,
  selected = false,
  acted = false,
  onPlay,
  onSelect,
  onWoundsChange,
  onStrainChange,
  onColorChange,
  states,
  onConditionAdd,
  onConditionRemove,
  onRemove,
  onCritAdd,
  onMinionCrit,
  onCritHeal,
}: CombatantCardProps) {
  const { tx, language } = useCatalog();
  const title = combatantTitle(combatant, language);
  const [picking, setPicking] = useState(false);
  const incapacitated = isCombatantIncapacitated(combatant);
  const cardClass = cardClasses({ incapacitated, acted, selected });
  return (
    <article
      data-color={combatant.color ?? undefined}
      data-incapacitated={incapacitated ? "true" : "false"}
      data-acted={acted ? "true" : "false"}
      className={`space-y-2 rounded-lg border p-3 text-slate-100 ${cardClass}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <TokenDisc
            combatant={combatant}
            acted={acted}
            open={picking}
            onToggle={() => setPicking((open) => !open)}
          />
          <h3
            className={`truncate text-base font-semibold ${incapacitated ? "line-through text-slate-400" : ""}`}
          >
            {onSelect ? (
              <button
                type="button"
                aria-pressed={selected}
                onClick={onSelect}
                className="max-w-full truncate text-left hover:text-amber-300 focus:outline-none focus-visible:underline"
              >
                {title}
              </button>
            ) : (
              title
            )}
          </h3>
          <GroupStanding combatant={combatant} />
          {incapacitated && (
            <span className="shrink-0 rounded bg-rose-950/80 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-rose-300 ring-1 ring-rose-700/60">
              {tx.combat.incapacitated}
            </span>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {onPlay && <PlayButton title={title} onPlay={onPlay} />}
          <button
            type="button"
            aria-label={tx.combat.removeNamed(title)}
            onClick={onRemove}
            className="rounded border border-slate-700 px-2 py-0.5 text-xs text-slate-300 hover:border-rose-500 hover:text-rose-200"
          >
            {tx.combat.remove}
          </button>
        </div>
      </div>
      <CombatantSummary
        type={combatant.type}
        npc={npc}
        ruleLookup={ruleLookup}
      />
      <StatTracker
        label={tx.combat.wounds}
        value={combatant.wounds}
        threshold={pooledWoundThreshold(combatant)}
        onChange={onWoundsChange}
      />
      {combatant.type === "nemesis" &&
        combatant.strainThreshold !== undefined && (
          <StatTracker
            label={tx.combat.strain}
            value={combatant.strain}
            threshold={combatant.strainThreshold}
            onChange={onStrainChange}
          />
        )}
      <Conditions
        conditions={combatant.conditions}
        states={states}
        ruleLookup={ruleLookup}
        onAdd={onConditionAdd}
        onRemove={onConditionRemove}
      />
      <CombatantCrits
        title={title}
        crits={combatant.crits}
        table={criticalInjuries}
        ruleLookup={ruleLookup}
        minion={combatant.type === "minion"}
        due={isCritDue(combatant)}
        onAdd={onCritAdd}
        onMinion={onMinionCrit}
        onHeal={onCritHeal}
      />
      {picking && (
        <fieldset
          aria-label={tx.combat.tokenColor}
          className="flex items-center gap-1.5 border-0 p-0 pt-1"
        >
          <button
            type="button"
            aria-label={tx.combat.noColor}
            aria-pressed={combatant.color === null}
            onClick={() => {
              onColorChange(null);
              setPicking(false);
            }}
            className={`h-5 w-5 rounded-full border border-slate-600 bg-slate-950 text-[10px] leading-none text-slate-400 ${combatant.color === null ? ACTIVE_RING : ""}`}
          >
            {"×"}
          </button>
          {COMBATANT_COLORS.map((color) => (
            <button
              key={color}
              type="button"
              aria-label={tx.combat.colors[color]}
              aria-pressed={combatant.color === color}
              onClick={() => {
                onColorChange(color);
                setPicking(false);
              }}
              className={`h-5 w-5 rounded-full ${COLOR_SWATCHES[color]} ${combatant.color === color ? ACTIVE_RING : ""}`}
            />
          ))}
        </fieldset>
      )}
    </article>
  );
}
