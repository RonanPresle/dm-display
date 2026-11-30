import type { NpcRecord } from "@dm-display/shared";
import { useState } from "react";
import type { Combatant, CombatantColor } from "../utils/combatState";
import { CombatNpcPicker } from "./CombatNpcPicker";
import { CombatantCard } from "./CombatantCard";

export type CombatViewProps = {
  npcs: NpcRecord[];
  showWorld: boolean;
  combatants: Combatant[];
  onAdd: (npc: NpcRecord, count: number) => void;
  onWoundsChange?: (id: string, wounds: number) => void;
  onStrainChange?: (id: string, strain: number) => void;
  onColorChange?: (id: string, color: CombatantColor | null) => void;
  onRemove?: (id: string) => void;
  onClear?: () => void;
};

const EMPTY_CLS =
  "rounded-lg border border-slate-800 bg-slate-900/50 p-4 text-sm text-slate-400";
const BTN_MUTED =
  "rounded-md border border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-300 hover:border-slate-500 hover:text-slate-100";
const BTN_DANGER =
  "rounded-md bg-rose-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-rose-500";

export function CombatView({
  npcs,
  showWorld,
  combatants,
  onAdd,
  onWoundsChange,
  onStrainChange,
  onColorChange,
  onRemove,
  onClear,
}: CombatViewProps) {
  const [confirmingClear, setConfirmingClear] = useState(false);
  if (combatants.length === 0 && confirmingClear) {
    setConfirmingClear(false);
  }

  return (
    <div className="space-y-4">
      <CombatNpcPicker npcs={npcs} showWorld={showWorld} onAdd={onAdd} />
      {combatants.length === 0 ? (
        <p className={EMPTY_CLS}>
          No combatants in the fight yet. Choose an NPC above to start combat.
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-slate-300">
              {`${combatants.length} ${combatants.length === 1 ? "combatant" : "combatants"}`}
            </p>
            {confirmingClear ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmingClear(false);
                    onClear?.();
                  }}
                  className={BTN_DANGER}
                >
                  Confirm clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingClear(false)}
                  className={BTN_MUTED}
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingClear(true)}
                className={`${BTN_MUTED} hover:border-rose-500 hover:text-rose-200`}
              >
                Clear fight
              </button>
            )}
          </div>
          <ul
            aria-label="Active combatants"
            className="grid gap-3 md:grid-cols-2"
          >
            {combatants.map((c) => (
              <li key={c.id}>
                <CombatantCard
                  combatant={c}
                  onWoundsChange={(w) => onWoundsChange?.(c.id, w)}
                  onStrainChange={(s) => onStrainChange?.(c.id, s)}
                  onColorChange={(color) => onColorChange?.(c.id, color)}
                  onRemove={() => onRemove?.(c.id)}
                />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
