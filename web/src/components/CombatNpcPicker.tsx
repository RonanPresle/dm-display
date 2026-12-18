import type { NpcRecord } from "@dm-display/shared";
import { useState, type FormEvent } from "react";
import { useCatalog } from "../i18n/useCatalog";
import { npcName } from "../utils/npcDisplay";
import {
  MAX_QUANTITY,
  MIN_QUANTITY,
  parseQuantity,
} from "../utils/npcQuantity";
import { Button } from "./ui/Button";
import { fieldClass } from "./ui/Field";

export type CombatNpcPickerProps = {
  npcs: NpcRecord[];
  showWorld?: boolean;
  onAdd: (npc: NpcRecord, count: number) => void;
};

const CTRL = `${fieldClass} min-h-[34px] px-2! py-1! text-[13px]!`;

/** "Ajouter des adversaires": NPC, quantity and Ajouter on one row (canvas). */
export function CombatNpcPicker({
  npcs,
  showWorld = false,
  onAdd,
}: CombatNpcPickerProps) {
  const { tx, language } = useCatalog();
  const [selectedId, setSelectedId] = useState("");
  const [qty, setQty] = useState("1");

  const selectedNpc = npcs.find((n) => n.id === selectedId) ?? npcs[0];
  const parsedQty = parseQuantity(qty);
  const canAdd = selectedNpc !== undefined && parsedQty !== null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedNpc || parsedQty === null) return;
    onAdd(selectedNpc, parsedQty);
    setQty("1");
  };

  return (
    <div className="border-t border-divider pt-3.5">
      <h3 className="mb-2 font-heading text-[13px] tracking-[0.08em] text-neutral-700 uppercase">
        {tx.combat.addForm}
      </h3>
      <form
        aria-label={tx.combat.addForm}
        onSubmit={handleSubmit}
        className="flex flex-wrap items-center gap-1.5"
      >
        <select
          aria-label={tx.combat.selectNpc}
          value={selectedNpc?.id ?? ""}
          disabled={npcs.length === 0}
          onChange={(e) => setSelectedId(e.target.value)}
          className={`${CTRL} w-auto! min-w-0 flex-1`}
        >
          {npcs.length === 0 ? (
            <option value="" disabled>
              {tx.combat.noNpcs}
            </option>
          ) : (
            npcs.map((npc) => {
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
          className={`${CTRL} w-[54px]!`}
        />
        <Button
          type="submit"
          variant="primary"
          disabled={!canAdd}
          className="px-3! py-[7px]!"
        >
          {tx.combat.add}
        </Button>
      </form>
    </div>
  );
}
