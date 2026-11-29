import type { Npc } from "@dm-display/shared";

export function matchesNpcQuery(npc: Npc, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  const fields = [npc.name, npc.type, ...npc.skills.map((s) => s.name)];
  return fields.some((field) => field.toLowerCase().includes(needle));
}
