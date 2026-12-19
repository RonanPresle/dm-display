import type { CriticalInjury, NpcRecord, RuleEntry } from "@dm-display/shared";
import { memo, useMemo, useState } from "react";
import { useCatalog } from "../i18n/useCatalog";
import type {
  CombatDispatch,
  CombatView as CombatViewState,
} from "../utils/combat";
import type { Combatant } from "../utils/combatState";
import { EMPTY_RULE_LOOKUP, type RuleLookup } from "../utils/ruleLookup";
import { CombatNpcPicker } from "./CombatNpcPicker";
import { CombatStatsPanel } from "./CombatStatsPanel";
import { CombatantCard } from "./CombatantCard";
import { InitiativePanel } from "./InitiativePanel";
import { Button } from "./ui/Button";

export type CombatViewProps = {
  npcs: NpcRecord[];
  allNpcs?: NpcRecord[];
  showWorld: boolean;
  ruleLookup?: RuleLookup;
  /** Every entry of the states rule file. */
  states?: readonly RuleEntry[];
  criticalInjuries?: readonly CriticalInjury[];
  view: CombatViewState;
  dispatch: CombatDispatch;
  onOpenInNpc: (npcId: string) => void;
  onPortraitClick?: (src: string) => void;
};

const COL = "flex flex-col px-5 pt-5 pb-7 lg:min-h-0 lg:overflow-y-auto";
const COLUMNS_CLS =
  "grid min-h-0 flex-1 lg:grid-cols-[minmax(220px,0.75fr)_minmax(0,2fr)_minmax(260px,1fr)]";
/** Canvas small buttons: the variant padding and size, overridden. */
const BTN_SM = "px-2.5 py-1 text-[13px]";

type CombatantItemProps = Pick<
  CombatViewProps,
  "ruleLookup" | "criticalInjuries" | "states" | "dispatch"
> & {
  combatant: Combatant;
  npc: NpcRecord | undefined;
  selected: boolean;
  acted: boolean;
  playable: boolean;
};

/**
 * One Combatant card bound to its id. Memoized on stable props, so a change
 * to one Combatant leaves the others still.
 */
const CombatantItem = memo(function CombatantItem(p: CombatantItemProps) {
  const { combatant: c, dispatch } = p;
  const id = c.id;
  return (
    <li>
      <CombatantCard
        combatant={c}
        npc={p.npc}
        ruleLookup={p.ruleLookup}
        criticalInjuries={p.criticalInjuries}
        onCritAdd={(total) => dispatch({ type: "addCrit", id, total })}
        onMinionCrit={() => dispatch({ type: "dropMinion", id })}
        onCritHeal={(critId) => dispatch({ type: "healCrit", id, critId })}
        selected={p.selected}
        acted={p.acted}
        onPlay={
          p.playable
            ? () => dispatch({ type: "fill", combatantId: id })
            : undefined
        }
        onSelect={() => dispatch({ type: "select", id })}
        onWoundsChange={(value) => dispatch({ type: "wounds", id, value })}
        onStrainChange={(value) => dispatch({ type: "strain", id, value })}
        onColorChange={(color) => dispatch({ type: "color", id, color })}
        states={p.states}
        onConditionAdd={(condition) =>
          dispatch({ type: "addCondition", id, condition })
        }
        onConditionRemove={(condition) =>
          dispatch({ type: "removeCondition", id, condition })
        }
        onRemove={() => dispatch({ type: "remove", id })}
      />
    </li>
  );
});

export const CombatView = memo(function CombatView({
  npcs,
  allNpcs,
  showWorld,
  view,
  dispatch,
  ruleLookup = EMPTY_RULE_LOOKUP,
  states,
  criticalInjuries,
  onOpenInNpc,
  onPortraitClick,
}: CombatViewProps) {
  const { tx } = useCatalog();
  const [confirming, setConfirming] = useState(false);
  const { combatants } = view;
  if (combatants.length === 0 && confirming) setConfirming(false);
  const selectedCombatant =
    combatants.find((c) => c.id === view.selectedCombatantId) ?? null;
  const confirm = () => {
    setConfirming(false);
    dispatch({ type: "clear" });
  };
  const ask = () => setConfirming(true);
  const cancel = () => setConfirming(false);
  const add = (npc: NpcRecord, count: number) =>
    dispatch({ type: "add", npc, count });

  const npcById = useMemo(
    () => new Map((allNpcs ?? npcs).map((n) => [n.id, n])),
    [allNpcs, npcs],
  );
  const npcOf = (c: Combatant) => npcById.get(c.npcId);

  return (
    <div className={COLUMNS_CLS}>
      <section
        aria-label={tx.combat.adversariesColumn}
        className={`${COL} gap-3.5 border-divider lg:border-r`}
      >
        <InitiativePanel view={view} dispatch={dispatch} />
        <CombatNpcPicker npcs={npcs} showWorld={showWorld} onAdd={add} />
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
                acted={view.actedIds.has(c.id)}
                playable={view.playableIds.has(c.id)}
                dispatch={dispatch}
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
            onOpenInNpc={onOpenInNpc}
            onPortraitClick={onPortraitClick}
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
