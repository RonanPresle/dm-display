import type { FormEvent } from "react";
import { useCatalog } from "../i18n/useCatalog";
import type { NpcAddControl } from "../hooks/useNpcAddToCombat";
import { MAX_QUANTITY, MIN_QUANTITY } from "../utils/npcQuantity";

export type NpcAddFormProps = {
  /** The NPC's name in the chosen Language. */
  name: string;
  control: NpcAddControl;
  /** The card's quiet button, or the sheet header's primary one. */
  variant: "card" | "sheet";
};

const QTY =
  "w-14 rounded border border-divider bg-bg px-2 py-1 text-xs text-text focus:border-accent dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-amber-400 focus:outline-none";
const BTN =
  "rounded px-2.5 py-1 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-50";
const BTN_VARIANT = {
  card: "border border-amber-500/60 text-amber-200 hover:bg-amber-500/10",
  sheet:
    "bg-accent text-neutral-900 hover:bg-accent-400 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400",
} as const;

/** Quantity and **Au combat**, with the inline "Ajouté au combat ×N". */
export function NpcAddForm({ name, control, variant }: NpcAddFormProps) {
  const { tx } = useCatalog();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (control.valid) control.onAdd();
  };
  return (
    <form onSubmit={submit} className="flex flex-wrap items-center gap-2">
      <input
        type="number"
        min={MIN_QUANTITY}
        max={MAX_QUANTITY}
        step={1}
        aria-label={tx.npcs.quantityFor(name)}
        value={control.value}
        onChange={(e) => control.onChange(e.target.value)}
        className={QTY}
      />
      <button
        type="submit"
        disabled={!control.valid}
        className={`${BTN} ${BTN_VARIANT[variant]}`}
      >
        {tx.npcs.addToCombat}
      </button>
      {control.added !== null && (
        <output className="text-xs font-medium text-emerald-300">
          {tx.npcs.added(control.added)}
        </output>
      )}
    </form>
  );
}
