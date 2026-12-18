import {
  pickText,
  type CriticalInjury,
  type NpcRecord,
  type RuleEntry,
} from "@dm-display/shared";
import { Play, X } from "lucide-react";
import { useState, type MouseEvent } from "react";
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
import { RuleReference } from "./RuleMarkupText";
import { BADGE, TYPE_BADGE } from "./npcBadges";
import { WeaponLine } from "./NpcSheet";
import { TOKEN_HEX, tokenStyle } from "./tokenColors";
import { Button } from "./ui/Button";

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

const ICON_BTN =
  "flex shrink-0 cursor-pointer border-0 bg-transparent p-[3px] text-neutral-600 hover:text-text";

/** Clicks on these act on their own; anywhere else on the card selects it. */
const OWN_CLICK = "button, input, select, textarea, a, form, fieldset";

function QuickStats({ npc }: { npc: NpcRecord }) {
  const { tx } = useCatalog();
  const q = tx.combat.quick;
  const { characteristics: c, defense } = npc;
  const stats: [string, string | number][] = [
    [q.soak, npc.soak],
    [q.defense, `${defense.melee}/${defense.ranged}`],
    [q.brawn, c.brawn],
    [q.agility, c.agility],
    [q.willpower, c.willpower],
  ];
  return (
    <p className="m-0 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-neutral-800 tabular-nums">
      {stats.map(([k, v]) => (
        <span key={k}>
          <span className="text-neutral-600">{k}</span> {v}
        </span>
      ))}
    </p>
  );
}

function CombatantWeapons(props: { npc: NpcRecord; ruleLookup: RuleLookup }) {
  const { npc, ruleLookup } = props;
  const { tx } = useCatalog();
  if (npc.weapons.length === 0) return null;
  return (
    <ul
      aria-label={tx.npcSheet.weapons}
      className="m-0 flex flex-col gap-0.5 p-0 text-[12.5px] leading-[1.4]"
    >
      {npc.weapons.map((w, i) => (
        <li key={i}>
          <WeaponLine weapon={w} ruleLookup={ruleLookup} />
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
  const options = states.filter((s) => !p.conditions.includes(s.id));
  return (
    <>
      <ul aria-label={tx.combat.conditions} className="contents">
        {p.conditions.map((id) => (
          <li
            key={id}
            className="inline-flex items-center gap-1 rounded-[calc(var(--radius-md)*0.75)] bg-accent-100 py-0.5 pr-1 pl-2 text-[11px] tracking-[0.02em] text-accent-800"
          >
            <RuleReference type="states" id={id} lookup={p.ruleLookup} />
            <button
              type="button"
              aria-label={tx.combat.removeCondition(nameOf(id))}
              onClick={() => p.onRemove(id)}
              className="flex cursor-pointer border-0 bg-transparent px-0.5 py-0 text-inherit"
            >
              <X aria-hidden="true" size={11} strokeWidth={1.8} />
            </button>
          </li>
        ))}
      </ul>
      <select
        aria-label={tx.combat.addCondition}
        value=""
        onChange={(e) => e.target.value && p.onAdd(e.target.value)}
        className="cursor-pointer rounded-sm border border-dashed border-divider bg-transparent px-1 py-0.5 text-[11.5px] text-accent-700"
      >
        <option value="">{tx.combat.addCondition}</option>
        {options.map((s) => (
          <option key={s.id} value={s.id}>
            {nameOf(s.id)}
          </option>
        ))}
      </select>
    </>
  );
}

function GroupStanding({ combatant }: { combatant: Combatant }) {
  const { tx } = useCatalog();
  if (combatant.type !== "minion") return null;
  return (
    <span className="shrink-0 text-[12.5px] text-neutral-700 tabular-nums">
      {tx.combat.groupStanding(standingMembers(combatant), combatant.members)}
    </span>
  );
}

function ColorPicker(props: {
  color: CombatantColor | null;
  onPick: (color: CombatantColor | null) => void;
}) {
  const { tx } = useCatalog();
  const ring = (on: boolean) =>
    on ? "0 0 0 2px var(--color-bg), 0 0 0 4px var(--color-accent)" : "none";
  return (
    <fieldset
      aria-label={tx.combat.tokenColor}
      className="absolute top-[30px] -left-1.5 z-30 m-0 grid min-w-0 cursor-default grid-cols-[repeat(4,30px)] gap-2 rounded-md border border-divider bg-bg p-2.5 shadow-md"
    >
      {COMBATANT_COLORS.map((color) => (
        <button
          key={color}
          type="button"
          aria-label={tx.combat.colors[color]}
          title={tx.combat.colors[color]}
          aria-pressed={props.color === color}
          onClick={() => props.onPick(color)}
          style={{
            background: TOKEN_HEX[color],
            boxShadow: ring(props.color === color),
          }}
          className="size-[30px] cursor-pointer rounded-full border border-[rgb(128_128_128/0.6)] p-0"
        />
      ))}
      <button
        type="button"
        aria-pressed={props.color === null}
        onClick={() => props.onPick(null)}
        className="col-span-full cursor-pointer rounded-sm border border-dashed border-divider bg-transparent p-1 text-xs text-neutral-700"
      >
        {tx.combat.noColor}
      </button>
    </fieldset>
  );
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
      style={tokenStyle(combatant.color)}
      className="relative grid size-6 cursor-pointer place-items-center rounded-full p-0 text-xs font-bold tabular-nums"
    >
      {combatant.token}
      {props.acted && (
        <span
          aria-label={tx.combat.acted}
          className="absolute -right-[5px] -bottom-1 size-[13px] rounded-full border border-divider bg-bg text-center text-[10px] leading-[13px] text-accent-800"
        >
          {"✓"}
        </span>
      )}
    </button>
  );
}

function PlayButton(props: { title: string; onPlay: () => void }) {
  const { tx } = useCatalog();
  return (
    <Button
      variant="secondary"
      aria-label={tx.combat.playNamed(props.title)}
      title={tx.combat.playNamed(props.title)}
      onClick={props.onPlay}
      className="shrink-0 gap-1 px-[9px] py-0.5 text-[12.5px]"
    >
      <Play aria-hidden="true" size={11} strokeWidth={1.5} />
      {tx.combat.play}
    </Button>
  );
}

/** Token and its colour picker, name, type, group size, Joue and remove. */
function CardHeader(props: {
  combatant: Combatant;
  title: string;
  acted: boolean;
  selected: boolean;
  incapacitated: boolean;
  onPlay?: () => void;
  onSelect?: () => void;
  onColorChange: (color: CombatantColor | null) => void;
  onRemove: () => void;
}) {
  const { combatant, title, acted, selected, incapacitated } = props;
  const { onPlay, onSelect, onColorChange, onRemove } = props;
  const { tx } = useCatalog();
  const [picking, setPicking] = useState(false);
  return (
    // The name keeps its own line when space runs short: badges and Joue wrap below it.
    <div className="flex min-w-0 items-start gap-2">
      <span className="relative flex shrink-0">
        <TokenDisc
          combatant={combatant}
          acted={acted}
          open={picking}
          onToggle={() => setPicking((open) => !open)}
        />
        {picking && (
          <ColorPicker
            color={combatant.color}
            onPick={(color) => {
              onColorChange(color);
              setPicking(false);
            }}
          />
        )}
      </span>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1">
        <h3
          className={`m-0 min-w-0 font-heading text-[19px] leading-tight font-semibold wrap-anywhere ${incapacitated ? "line-through" : ""}`}
        >
          {onSelect ? (
            <button
              type="button"
              aria-pressed={selected}
              onClick={onSelect}
              className="max-w-full cursor-pointer border-0 bg-transparent p-0 text-left font-[inherit] text-inherit [text-decoration:inherit]"
            >
              {title}
            </button>
          ) : (
            title
          )}
        </h3>
        <span className={`${BADGE} ${TYPE_BADGE[combatant.type]}`}>
          {tx.adversaryTypes[combatant.type]}
        </span>
        <GroupStanding combatant={combatant} />
        {onPlay && (
          <span className="ml-auto">
            <PlayButton title={title} onPlay={onPlay} />
          </span>
        )}
      </div>
      <button
        type="button"
        aria-label={tx.combat.removeNamed(title)}
        title={tx.combat.remove}
        onClick={onRemove}
        className={ICON_BTN}
      >
        <X aria-hidden="true" size={14} strokeWidth={1.5} />
      </button>
    </div>
  );
}

/** Card frame: Token colour stripe, accent border when selected, dimmed once played. */
function cardLook(
  c: Combatant,
  s: { selected: boolean; acted: boolean; incapacitated: boolean },
) {
  const shadows = [
    c.color ? `inset 4px 0 0 ${TOKEN_HEX[c.color]}` : "",
    s.selected ? "var(--shadow-sm)" : "",
  ].filter(Boolean);
  return {
    style: {
      boxShadow: shadows.length > 0 ? shadows.join(", ") : "none",
      opacity: s.acted ? 0.45 : s.incapacitated ? 0.7 : 1,
    },
    className: s.selected ? "border-accent" : "border-divider",
  };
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
  const incapacitated = isCombatantIncapacitated(combatant);
  const look = cardLook(combatant, { selected, acted, incapacitated });
  const selectFromCard = (e: MouseEvent) => {
    if (e.target instanceof Element && e.target.closest(OWN_CLICK)) return;
    onSelect?.();
  };
  return (
    // The name button selects for keyboard users; the card is a larger mouse target.
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <article
      data-color={combatant.color ?? undefined}
      data-incapacitated={incapacitated ? "true" : "false"}
      data-acted={acted ? "true" : "false"}
      onClick={selectFromCard}
      style={look.style}
      className={`flex cursor-pointer flex-col gap-2 rounded-md border px-3 py-2.5 ${look.className}`}
    >
      <CardHeader
        combatant={combatant}
        title={title}
        acted={acted}
        selected={selected}
        incapacitated={incapacitated}
        onPlay={onPlay}
        onSelect={onSelect}
        onColorChange={onColorChange}
        onRemove={onRemove}
      />
      {incapacitated && (
        <span className="self-start rounded-[calc(var(--radius-md)*0.75)] border border-accent-800 px-[7px] py-px text-[11px] text-accent-800">
          {tx.combat.incapacitated}
        </span>
      )}
      {npc && <QuickStats npc={npc} />}
      {npc && <CombatantWeapons npc={npc} ruleLookup={ruleLookup} />}
      <div className="flex flex-col gap-1.5 border-t border-divider pt-2">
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
      </div>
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
        leading={
          <Conditions
            conditions={combatant.conditions}
            states={states}
            ruleLookup={ruleLookup}
            onAdd={onConditionAdd}
            onRemove={onConditionRemove}
          />
        }
      />
    </article>
  );
}
