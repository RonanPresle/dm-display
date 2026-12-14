import type { CriticalInjury, NpcRecord, RuleEntry } from "@dm-display/shared";
import { useState } from "react";
import { useCatalog } from "../i18n/useCatalog";
import type { Combatant, CombatantColor } from "../utils/combatState";
import { EMPTY_RULE_LOOKUP, type RuleLookup } from "../utils/ruleLookup";
import { CombatNpcPicker } from "./CombatNpcPicker";
import { CombatStatsPanel } from "./CombatStatsPanel";
import { CombatantCard } from "./CombatantCard";
import { InitiativePanel, type InitiativeProps } from "./InitiativePanel";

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

const EMPTY_CLS =
  "rounded-lg border border-slate-800 bg-slate-900/50 p-4 text-sm text-slate-400";
const BTN_MUTED =
  "rounded-md border border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-300 hover:border-slate-500 hover:text-slate-100";
const BTN_CLEAR = `${BTN_MUTED} hover:border-rose-500 hover:text-rose-200`;
const BTN_DANGER =
  "rounded-md bg-rose-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-rose-500";
const COLUMNS_CLS =
  "grid items-start gap-4 lg:grid-cols-[minmax(15rem,18rem)_minmax(0,1fr)_minmax(20rem,26rem)]";
const Btn = (p: { label: string; onClick: () => void; cls: string }) => (
  <button type="button" onClick={p.onClick} className={p.cls}>
    {p.label}
  </button>
);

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
      <section aria-label={tx.combat.adversariesColumn} className="space-y-3">
        <CombatNpcPicker
          npcs={npcs}
          showWorld={showWorld}
          ruleLookup={ruleLookup}
          onAdd={onAdd}
        />
        <InitiativePanel {...initiative} />
      </section>
      <section aria-label={tx.combat.fightColumn} className="min-w-0 space-y-3">
        {combatants.length === 0 ? (
          <p className={EMPTY_CLS}>{tx.combat.empty}</p>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-slate-300">
                {tx.combat.count(combatants.length)}
              </p>
              {confirming ? (
                <div className="flex items-center gap-2">
                  <Btn
                    label={tx.combat.confirm}
                    onClick={confirm}
                    cls={BTN_DANGER}
                  />
                  <Btn
                    label={tx.combat.cancel}
                    onClick={cancel}
                    cls={BTN_MUTED}
                  />
                </div>
              ) : (
                <Btn label={tx.combat.clear} onClick={ask} cls={BTN_CLEAR} />
              )}
            </div>
            <ul aria-label={tx.combat.list} className="grid gap-3">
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
                    onSelect={() =>
                      onSelect(selectedCombatantId === c.id ? null : c.id)
                    }
                    onWoundsChange={(w) => handlers.onWoundsChange(c.id, w)}
                    onStrainChange={(s) => handlers.onStrainChange(c.id, s)}
                    onColorChange={(col) => handlers.onColorChange(c.id, col)}
                    states={states}
                    onConditionAdd={(k) => handlers.onConditionAdd(c.id, k)}
                    onConditionRemove={(k) =>
                      handlers.onConditionRemove(c.id, k)
                    }
                    onRemove={() => handlers.onRemove(c.id)}
                  />
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
      <section aria-label={tx.combat.sheetColumn} className="min-w-0">
        {selectedCombatant ? (
          <CombatStatsPanel
            combatant={selectedCombatant}
            npc={npcOf(selectedCombatant)}
            ruleLookup={ruleLookup}
            onClose={() => onSelect(null)}
            onOpenInNpc={handlers.onOpenInNpc}
            onPortraitClick={handlers.onPortraitClick}
          />
        ) : (
          <p className={EMPTY_CLS}>{tx.combat.noSelection}</p>
        )}
      </section>
    </div>
  );
}
