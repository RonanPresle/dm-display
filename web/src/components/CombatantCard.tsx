import type { NpcRecord } from "@dm-display/shared";
import { useState } from "react";
import type { Catalog } from "../i18n/catalog";
import { useCatalog } from "../i18n/useCatalog";
import {
  COMBATANT_COLORS,
  combatantTitle,
  isCombatantIncapacitated,
  type Combatant,
  type CombatantColor,
} from "../utils/combatState";
import { EMPTY_RULE_LOOKUP, type RuleLookup } from "../utils/ruleLookup";
import { GameText } from "./GameText";
import { BADGE, TYPE_BADGE } from "./npcBadges";
import { NpcShortStats } from "./NpcStatsLine";
import { WeaponQualities } from "./NpcSheet";

export type CombatantCardProps = {
  combatant: Combatant;
  /** The live NPC, for quick stats and weapons; absent when it is no longer loaded. */
  npc?: NpcRecord;
  ruleLookup?: RuleLookup;
  selected?: boolean;
  onSelect?: () => void;
  onWoundsChange: (wounds: number) => void;
  onStrainChange: (strain: number) => void;
  onColorChange: (color: CombatantColor | null) => void;
  onRemove: () => void;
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

const STEP_BTN =
  "h-7 w-7 rounded border border-slate-700 bg-slate-950 text-sm font-medium text-slate-100 hover:border-amber-400 disabled:cursor-not-allowed disabled:opacity-40";
const NUM_INPUT =
  "h-7 w-14 rounded border border-slate-700 bg-slate-950 px-1.5 text-center text-xs text-slate-100 focus:border-amber-400 focus:outline-none";
const ACTIVE_RING = "ring-2 ring-slate-200 ring-offset-1 ring-offset-slate-900";

type StatTrackerProps = {
  label: Catalog["combat"]["wounds"];
  value: number;
  threshold: number;
  onChange: (value: number) => void;
};

function StatTracker({ label, value, threshold, onChange }: StatTrackerProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const handleInput = (raw: string) => {
    setDraft(raw);
    const trimmed = raw.trim();
    if (!/^\d+$/.test(trimmed)) return;
    const next = Number(trimmed);
    if (Number.isSafeInteger(next)) onChange(next);
  };
  const step = (next: number) => {
    setDraft(null);
    onChange(next);
  };
  return (
    <div className="flex items-center gap-2 text-xs text-slate-300">
      <span className="w-14 font-medium">{label.name}</span>
      <button
        type="button"
        aria-label={label.decrease}
        disabled={value <= 0}
        onClick={() => step(Math.max(0, value - 1))}
        className={STEP_BTN}
      >
        {"-"}
      </button>
      <input
        type="number"
        min={0}
        step={1}
        aria-label={label.name}
        value={draft ?? String(value)}
        onChange={(e) => handleInput(e.target.value)}
        onBlur={() => setDraft(null)}
        className={NUM_INPUT}
      />
      <span className="text-slate-400">{`/ ${threshold}`}</span>
      <button
        type="button"
        aria-label={label.increase}
        onClick={() => step(value + 1)}
        className={STEP_BTN}
      >
        {"+"}
      </button>
    </div>
  );
}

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

export function CombatantCard({
  combatant,
  npc,
  ruleLookup = EMPTY_RULE_LOOKUP,
  selected = false,
  onSelect,
  onWoundsChange,
  onStrainChange,
  onColorChange,
  onRemove,
}: CombatantCardProps) {
  const { tx, language } = useCatalog();
  const title = combatantTitle(combatant, language);
  const [picking, setPicking] = useState(false);
  const incapacitated = isCombatantIncapacitated(combatant);
  const cardTone = incapacitated
    ? "border-rose-700/70 bg-rose-950/20 opacity-80"
    : "border-slate-800 bg-slate-900/80";
  const ring = selected ? " ring-2 ring-amber-400/70" : "";
  return (
    <article
      data-color={combatant.color ?? undefined}
      data-incapacitated={incapacitated ? "true" : "false"}
      className={`space-y-2 rounded-lg border p-3 text-slate-100 ${cardTone}${ring}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            aria-label={tx.combat.tokenButton(combatant.token)}
            aria-expanded={picking}
            onClick={() => setPicking((open) => !open)}
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${combatant.color ? `${COLOR_SWATCHES[combatant.color]} text-slate-900` : "border border-dashed border-slate-400 text-slate-300"}`}
          >
            {combatant.token}
          </button>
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
          {incapacitated && (
            <span className="shrink-0 rounded bg-rose-950/80 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-rose-300 ring-1 ring-rose-700/60">
              {tx.combat.incapacitated}
            </span>
          )}
        </div>
        <button
          type="button"
          aria-label={tx.combat.removeNamed(title)}
          onClick={onRemove}
          className="shrink-0 rounded border border-slate-700 px-2 py-0.5 text-xs text-slate-300 hover:border-rose-500 hover:text-rose-200"
        >
          {tx.combat.remove}
        </button>
      </div>
      <CombatantSummary
        type={combatant.type}
        npc={npc}
        ruleLookup={ruleLookup}
      />
      <StatTracker
        label={tx.combat.wounds}
        value={combatant.wounds}
        threshold={combatant.woundThreshold}
        onChange={onWoundsChange}
      />
      {combatant.strainThreshold !== undefined && (
        <StatTracker
          label={tx.combat.strain}
          value={combatant.strain}
          threshold={combatant.strainThreshold}
          onChange={onStrainChange}
        />
      )}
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
