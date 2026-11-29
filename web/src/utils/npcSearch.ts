import type { Npc } from "@dm-display/shared";

export function matchesNpcQuery(_npc: Npc, query: string): boolean {
  return query.trim().length === 0;
}
