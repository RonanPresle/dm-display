import type { NpcRecord } from "@dm-display/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import { parseQuantity } from "../utils/npcQuantity";

/** How long "Ajouté au combat ×N" stays after an add. */
export const ADDED_MS = 1500;
const DEFAULT_QUANTITY = "1";

/** What the card and the sheet of one NPC share: its quantity and its feedback. */
export type NpcAddControl = {
  /** The typed quantity, as text. */
  value: string;
  /** The count just added while the feedback shows. */
  added: number | null;
  /** Whether the typed quantity is a whole number from 1 to 20. */
  valid: boolean;
  onChange: (value: string) => void;
  onAdd: () => void;
};

/**
 * One quantity and one feedback per NPC, so its card and its sheet agree.
 * Returns nothing to add with when the caller cannot add.
 */
export function useNpcAddToCombat(
  onAddToCombat: (npc: NpcRecord, count: number) => void,
): (npc: NpcRecord) => NpcAddControl;
export function useNpcAddToCombat(
  onAddToCombat: ((npc: NpcRecord, count: number) => void) | undefined,
): ((npc: NpcRecord) => NpcAddControl) | undefined;
export function useNpcAddToCombat(
  onAddToCombat: ((npc: NpcRecord, count: number) => void) | undefined,
): ((npc: NpcRecord) => NpcAddControl) | undefined {
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [added, setAdded] = useState<Record<string, number>>({});
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const pending = timers.current;
    return () => {
      for (const t of pending.values()) clearTimeout(t);
    };
  }, []);

  const flash = useCallback((id: string, count: number) => {
    const old = timers.current.get(id);
    if (old !== undefined) clearTimeout(old);
    setAdded((prev) => ({ ...prev, [id]: count }));
    timers.current.set(
      id,
      setTimeout(() => {
        timers.current.delete(id);
        setAdded(({ [id]: _gone, ...rest }) => rest);
      }, ADDED_MS),
    );
  }, []);

  if (!onAddToCombat) return undefined;
  return (npc) => {
    const value = quantities[npc.id] ?? DEFAULT_QUANTITY;
    const count = parseQuantity(value);
    return {
      value,
      added: added[npc.id] ?? null,
      valid: count !== null,
      onChange: (next) =>
        setQuantities((prev) => ({ ...prev, [npc.id]: next })),
      onAdd: () => {
        if (count === null) return;
        onAddToCombat(npc, count);
        setQuantities((prev) => ({ ...prev, [npc.id]: DEFAULT_QUANTITY }));
        flash(npc.id, count);
      },
    };
  };
}
