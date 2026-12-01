import { renderRuleMarkupPlainText, type Npc } from "@dm-display/shared";

export function matchesNpcQuery(npc: Npc, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  const fields = [
    npc.name,
    npc.type,
    ...npc.skills.map((s) => s.name),
    ...npc.talents.flatMap((t) => [t.name, t.description]),
    ...npc.abilities.flatMap((a) => [a.name, a.description]),
    ...npc.weapons.flatMap((w) => [w.name, w.skill, ...w.qualities]),
  ];
  return fields.some((field) =>
    renderRuleMarkupPlainText(field).toLowerCase().includes(needle),
  );
}
