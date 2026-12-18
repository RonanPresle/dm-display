import type { CriticalInjury, NpcRecord, RuleEntry } from "@dm-display/shared";
import { memo, useMemo, useState } from "react";
import { useCatalog } from "../i18n/useCatalog";
import type { Combatant, CombatantColor } from "../utils/combatState";
import { EMPTY_RULE_LOOKUP, type RuleLookup } from "../utils/ruleLookup";
import { CombatNpcPicker } from "./CombatNpcPicker";
import { CombatStatsPanel } from "./CombatStatsPanel";
import { CombatantCard } from "./CombatantCard";
import { InitiativePanel, type InitiativeProps } from "./InitiativePanel";
import { Button } from "./ui/Button";

export type CombatViewProps = {
  npcs: NpcRecord[];
  allNpcs?: NpcRecord[];
  showWorld: boolean;
  ruleLookup?: RuleLookup;
  /** Every entry of the states rule file. */
  states?: readonly RuleEntry[];
  criticalInjuries?: readonly CriticalInjury[];
  combatants: Combatant[];
  selectedCombatantId: string | null;
  onSelect: (id: string | null) => void;
  onOpenInNpc: (npcId: string) => void;
  initiative: InitiativeProps;
  onAdd: (npc: NpcRecord, count: number) => void;
  onWoundsChange: (id: string, wounds: number) => void;
  onStrainChange: (id: string, strain: number) => void;
  onColorChange: (id: string, color: CombatantColor | null) => void;
  onConditionAdd: (id: string, condition: string) => void;
  onConditionRemove: (id: string, condition: string) => void;
  onRemove: (id: string) => void;
  onCritAdd: (id: string, total: number) => void;
  onMinionCrit: (id: string) => void;
  onCritHeal: (id: string, critId: string) => void;
  onClear: () => void;
  onPortraitClick?: (src: string) => void;
};

const COL = "flex flex-col px-5 pt-5 pb-7 lg:min-h-0 lg:overflow-y-auto";
const COLUMNS_CLS =
  "grid min-h-0 flex-1 lg:grid-cols-[minmax(220px,0.75fr)_minmax(0,2fr)_minmax(260px,1fr)]";
/** Canvas small buttons: the variant padding and size, overridden. */
const BTN_SM = "px-2.5 py-1 text-[13px]";

type CombatantItemProps = Pick<
  CombatViewProps,
  | "ruleLookup"
  | "criticalInjuries"
  | "states"
  | "onSelect"
  | "onWoundsChange"
  | "onStrainChange"
  | "onColorChange"
  | "onConditionAdd"
  | "onConditionRemove"
  | "onRemove"
  | "onCritAdd"
  | "onMinionCrit"
  | "onCritHeal"
> & {
  combatant: Combatant;
  npc: NpcRecord | undefined;
  selected: boolean;
  acted: boolean;
  playable: boolean;
  onFill: (id: string) => void;
};

/**
 * One Combatant card with its id-bound handlers. Memoized on stable props, so
 * a change to one Combatant leaves the others still.
 */
const CombatantItem = memo(function CombatantItem(p: CombatantItemProps) {
  const { combatant: c, onFill, onSelect } = p;
  return (
    <li>
      <CombatantCard
        combatant={c}
        npc={p.npc}
        ruleLookup={p.ruleLookup}
        criticalInjuries={p.criticalInjuries}
        onCritAdd={(t) => p.onCritAdd(c.id, t)}
        onMinionCrit={() => p.onMinionCrit(c.id)}
        onCritHeal={(k) => p.onCritHeal(c.id, k)}
        selected={p.selected}
        acted={p.acted}
        onPlay={p.playable ? () => onFill(c.id) : undefined}
        onSelect={() => onSelect(c.id)}
        onWoundsChange={(w) => p.onWoundsChange(c.id, w)}
        onStrainChange={(s) => p.onStrainChange(c.id, s)}
        onColorChange={(col) => p.onColorChange(c.id, col)}
        states={p.states}
        onConditionAdd={(k) => p.onConditionAdd(c.id, k)}
        onConditionRemove={(k) => p.onConditionRemove(c.id, k)}
        onRemove={() => p.onRemove(c.id)}
      />
    </li>
  );
});

export const CombatView = memo(function CombatView({
  npcs,
  allNpcs,
  showWorld,
  combatants,
  selectedCombatantId,
  onSelect,
  initiative,
  onAdd,
  ruleLookup = EMPTY_RULE_LOOKUP,
  states,
  criticalInjuries,
  ...handlers
}: CombatViewProps) {
  const { tx } = useCatalog();
  const [confirming, setConfirming] = useState(false);
  if (combatants.length === 0 && confirming) setConfirming(false);
  const selectedCombatant =
    combatants.find((c) => c.id === selectedCombatantId) ?? null;
  const confirm = () => {
    setConfirming(false);
    handlers.onClear();
  };
  const ask = () => setConfirming(true);
  const cancel = () => setConfirming(false);

  const npcById = useMemo(
    () => new Map((allNpcs ?? npcs).map((n) => [n.id, n])),
    [allNpcs, npcs],
  );
  const npcOf = (c: Combatant) => npcById.get(c.npcId);
  const actedIds = useMemo(
    () => new Set(initiative.slots.map((s) => s.combatantId)),
    [initiative.slots],
  );
  const playableIds = useMemo(
    () => new Set(initiative.playableIds),
    [initiative.playableIds],
  );

  return (
    <div className={COLUMNS_CLS}>
      <section
        aria-label={tx.combat.adversariesColumn}
        className={`${COL} gap-3.5 border-divider lg:border-r`}
      >
        <InitiativePanel {...initiative} />
        <CombatNpcPicker npcs={npcs} showWorld={showWorld} onAdd={onAdd} />
      </section>
      <section
        aria-label={tx.combat.fightColumn}
        className={`${COL} min-w-0 gap-3`}
      >
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1.5">
          <h3 className="m-0 text-[26px]">{tx.combat.list}</h3>
          {combatants.length > 0 && (
            <span className="text-[13px] text-neutral-700">
              {tx.combat.count(combatants.length)}
            </span>
          )}
          <span className="flex-1" />
          {confirming && (
            <div className="flex gap-1.5">
              <Button variant="primary" className={BTN_SM} onClick={confirm}>
                {tx.combat.confirm}
              </Button>
              <Button variant="secondary" className={BTN_SM} onClick={cancel}>
                {tx.combat.cancel}
              </Button>
            </div>
          )}
          {combatants.length > 0 && !confirming && (
            <Button variant="ghost" className="text-[13px]" onClick={ask}>
              {tx.combat.clear}
            </Button>
          )}
        </div>
        {combatants.length === 0 ? (
          <p className="m-0 rounded-md border border-dashed border-divider p-4 text-[13.5px] text-neutral-700">
            {tx.combat.empty}
          </p>
        ) : (
          <ul
            aria-label={tx.combat.list}
            className="grid grid-cols-[repeat(auto-fill,minmax(min(300px,100%),1fr))] items-start gap-3.5"
          >
            {combatants.map((c) => (
              <CombatantItem
                key={c.id}
                combatant={c}
                npc={npcOf(c)}
                ruleLookup={ruleLookup}
                criticalInjuries={criticalInjuries}
                states={states}
                selected={selectedCombatant?.id === c.id}
                acted={actedIds.has(c.id)}
                playable={playableIds.has(c.id)}
                onFill={initiative.onFill}
                onSelect={onSelect}
                onWoundsChange={handlers.onWoundsChange}
                onStrainChange={handlers.onStrainChange}
                onColorChange={handlers.onColorChange}
                onConditionAdd={handlers.onConditionAdd}
                onConditionRemove={handlers.onConditionRemove}
                onRemove={handlers.onRemove}
                onCritAdd={handlers.onCritAdd}
                onMinionCrit={handlers.onMinionCrit}
                onCritHeal={handlers.onCritHeal}
              />
            ))}
          </ul>
        )}
      </section>
      <section
        aria-label={tx.combat.sheetColumn}
        className={`${COL} min-w-0 gap-3 border-divider lg:border-l`}
      >
        {selectedCombatant ? (
          <CombatStatsPanel
            combatant={selectedCombatant}
            npc={npcOf(selectedCombatant)}
            ruleLookup={ruleLookup}
            onOpenInNpc={handlers.onOpenInNpc}
            onPortraitClick={handlers.onPortraitClick}
          />
        ) : (
          <p className="m-0 text-[13.5px] text-neutral-700 italic">
            {tx.combat.noSelection}
          </p>
        )}
      </section>
    </div>
  );
});
