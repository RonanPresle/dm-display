import type { CriticalInjury, NpcRecord, RuleEntry } from "@dm-display/shared";
import { useState } from "react";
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
const BTN_SM = "px-2.5! py-1! text-[13px]!";

export function CombatView({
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

  const npcOf = (c: Combatant) =>
    (allNpcs ?? npcs).find((n) => n.id === c.npcId);

  return (
    <div className={COLUMNS_CLS}>
      <section
        aria-label={tx.combat.adversariesColumn}
        className={`${COL} gap-3.5 border-divider lg:border-r`}
      >
        <InitiativePanel {...initiative} />
        <CombatNpcPicker
          npcs={npcs}
          showWorld={showWorld}
          ruleLookup={ruleLookup}
          onAdd={onAdd}
        />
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
            <Button variant="ghost" className="text-[13px]!" onClick={ask}>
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
              <li key={c.id}>
                <CombatantCard
                  combatant={c}
                  npc={npcOf(c)}
                  ruleLookup={ruleLookup}
                  criticalInjuries={criticalInjuries}
                  onCritAdd={(t) => handlers.onCritAdd(c.id, t)}
                  onMinionCrit={() => handlers.onMinionCrit(c.id)}
                  onCritHeal={(k) => handlers.onCritHeal(c.id, k)}
                  selected={selectedCombatant?.id === c.id}
                  acted={initiative.slots.some((s) => s.combatantId === c.id)}
                  onPlay={
                    initiative.playableIds.includes(c.id)
                      ? () => initiative.onFill(c.id)
                      : undefined
                  }
                  onSelect={() => onSelect(c.id)}
                  onWoundsChange={(w) => handlers.onWoundsChange(c.id, w)}
                  onStrainChange={(s) => handlers.onStrainChange(c.id, s)}
                  onColorChange={(col) => handlers.onColorChange(c.id, col)}
                  states={states}
                  onConditionAdd={(k) => handlers.onConditionAdd(c.id, k)}
                  onConditionRemove={(k) => handlers.onConditionRemove(c.id, k)}
                  onRemove={() => handlers.onRemove(c.id)}
                />
              </li>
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
}
