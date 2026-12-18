import type { NpcRecord } from "@dm-display/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import { parseQuantity } from "../utils/npcQuantity";
import { browserTimers, type Timers } from "../utils/timers";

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
  timers?: Timers,
): (npc: NpcRecord) => NpcAddControl;
export function useNpcAddToCombat(
  onAddToCombat: ((npc: NpcRecord, count: number) => void) | undefined,
  timers?: Timers,
): ((npc: NpcRecord) => NpcAddControl) | undefined;
export function useNpcAddToCombat(
  onAddToCombat: ((npc: NpcRecord, count: number) => void) | undefined,
  timers: Timers = browserTimers,
): ((npc: NpcRecord) => NpcAddControl) | undefined {
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [added, setAdded] = useState<Record<string, number>>({});
  const pendingFlashes = useRef(new Map<string, number>());
  useEffect(() => {
    const pending = pendingFlashes.current;
    return () => {
      for (const t of pending.values()) timers.clearTimeout(t);
    };
  }, [timers]);

  const flash = useCallback(
    (id: string, count: number) => {
      const old = pendingFlashes.current.get(id);
      if (old !== undefined) timers.clearTimeout(old);
      setAdded((prev) => ({ ...prev, [id]: count }));
      pendingFlashes.current.set(
        id,
        timers.setTimeout(() => {
          pendingFlashes.current.delete(id);
          setAdded(({ [id]: _gone, ...rest }) => rest);
        }, ADDED_MS),
      );
    },
    [timers],
  );

  // One control object per NPC while its inputs hold, so memoized cards skip.
  const [controls] = useState(
    () =>
      new WeakMap<
        NpcRecord,
        {
          value: string;
          added: number | null;
          add: unknown;
          timers: Timers;
          control: NpcAddControl;
        }
      >(),
  );
  if (!onAddToCombat) return undefined;
  return (npc) => {
    const value = quantities[npc.id] ?? DEFAULT_QUANTITY;
    const addedCount = added[npc.id] ?? null;
    const hit = controls.get(npc);
    if (
      hit &&
      hit.value === value &&
      hit.added === addedCount &&
      hit.add === onAddToCombat &&
      hit.timers === timers
    )
      return hit.control;
    const count = parseQuantity(value);
    const control: NpcAddControl = {
      value,
      added: addedCount,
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
    controls.set(npc, {
      value,
      added: addedCount,
      add: onAddToCombat,
      timers,
      control,
    });
    return control;
  };
}
