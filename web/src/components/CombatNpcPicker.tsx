import type { NpcRecord } from "@dm-display/shared";
import { useState, type FormEvent } from "react";
import { useCatalog } from "../i18n/useCatalog";
import { npcName } from "../utils/npcDisplay";
import type { RuleLookup } from "../utils/ruleLookup";
import { matchesNpcQuery } from "../utils/npcSearch";
import {
  MAX_QUANTITY,
  MIN_QUANTITY,
  parseQuantity,
} from "../utils/npcQuantity";

export type CombatNpcPickerProps = {
  npcs: NpcRecord[];
  showWorld?: boolean;
  ruleLookup: RuleLookup;
  onAdd: (npc: NpcRecord, count: number) => void;
};

const CTRL_CLS =
  "rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50";
const ADD_CLS =
  "rounded-md bg-amber-500 px-3 py-1.5 text-sm font-medium text-slate-950 hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50";

export function CombatNpcPicker({
  npcs,
  showWorld = false,
  ruleLookup,
  onAdd,
}: CombatNpcPickerProps) {
  const { tx, language } = useCatalog();
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [qty, setQty] = useState("1");

  const filtered = npcs.filter((npc) =>
    matchesNpcQuery(npc, query, ruleLookup),
  );
  const selectedNpc = filtered.find((n) => n.id === selectedId) ?? filtered[0];
  const parsedQty = parseQuantity(qty);
  const canAdd = selectedNpc !== undefined && parsedQty !== null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedNpc || parsedQty === null) return;
    onAdd(selectedNpc, parsedQty);
    setQty("1");
  };

  return (
    <form
      aria-label={tx.combat.addForm}
      onSubmit={handleSubmit}
      className="flex flex-col gap-2 rounded-lg border border-slate-800 bg-slate-900/70 p-3"
    >
      <input
        type="search"
        aria-label={tx.combat.filter}
        placeholder={tx.combat.filterPlaceholder}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className={`${CTRL_CLS} w-full`}
      />
      <select
        aria-label={tx.combat.selectNpc}
        value={selectedNpc?.id ?? ""}
        disabled={filtered.length === 0}
        onChange={(e) => setSelectedId(e.target.value)}
        className={`${CTRL_CLS} w-full`}
      >
        {filtered.length === 0 ? (
          <option value="" disabled>
            {npcs.length === 0 ? tx.combat.noNpcs : tx.combat.noMatch}
          </option>
        ) : (
          filtered.map((npc) => {
            const label = npcName(npc, language).text;
            return (
              <option key={npc.id} value={npc.id}>
                {showWorld ? `${label} (${npc.world})` : label}
              </option>
            );
          })
        )}
      </select>
      <input
        type="number"
        aria-label={tx.combat.quantity}
        min={MIN_QUANTITY}
        max={MAX_QUANTITY}
        step={1}
        value={qty}
        onChange={(e) => setQty(e.target.value)}
        className={`${CTRL_CLS} w-24`}
      />
      <button type="submit" disabled={!canAdd} className={ADD_CLS}>
        {tx.combat.add}
      </button>
    </form>
  );
}
