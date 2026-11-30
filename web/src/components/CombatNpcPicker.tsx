import type { NpcRecord } from "@dm-display/shared";
import type { FormEvent } from "react";

export type CombatNpcPickerProps = {
  npcs: NpcRecord[];
  showWorld?: boolean;
  onAdd: (npc: NpcRecord, count: number) => void;
};

const CTRL_CLS =
  "rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50";
const ADD_CLS =
  "rounded-md bg-amber-500 px-3 py-1.5 text-sm font-medium text-slate-950 hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50";

export function CombatNpcPicker({
  npcs,
  showWorld = false,
  onAdd,
}: CombatNpcPickerProps) {
  const selectedNpc = npcs[0];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (selectedNpc) onAdd(selectedNpc, 1);
  };

  return (
    <form
      aria-label="Add combatants"
      onSubmit={handleSubmit}
      className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/70 p-3"
    >
      <select
        aria-label="Select NPC"
        value={selectedNpc?.id ?? ""}
        onChange={() => {}}
        className={`${CTRL_CLS} min-w-48 flex-1`}
      >
        {npcs.map((npc) => (
          <option key={npc.id} value={npc.id}>
            {showWorld ? `${npc.name} (${npc.world})` : npc.name}
          </option>
        ))}
      </select>
      <input
        type="number"
        aria-label="Quantity"
        min={1}
        step={1}
        value="1"
        onChange={() => {}}
        className={`${CTRL_CLS} w-20`}
      />
      <button type="submit" className={ADD_CLS}>
        Add
      </button>
    </form>
  );
}
