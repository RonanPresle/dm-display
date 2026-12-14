import type { NpcRecord } from "@dm-display/shared";
import { ALL_WORLDS } from "./pages";

/**
 * The selected NPC's id after the World changes: kept only when that NPC is
 * in the new World (every NPC is, with no World selected).
 */
export function selectionAfterWorldChange(
  selectedId: string | null,
  npcs: NpcRecord[],
  world: string,
): string | null {
  if (selectedId === null || world === ALL_WORLDS) return selectedId;
  const inWorld = npcs.some((n) => n.id === selectedId && n.world === world);
  return inWorld ? selectedId : null;
}
