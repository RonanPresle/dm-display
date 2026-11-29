import type { Npc } from "@dm-display/shared";

export function matchesNpcQuery(npc: Npc, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return [npc.name, npc.type].some((field) =>
    field.toLowerCase().includes(needle),
  );
}
