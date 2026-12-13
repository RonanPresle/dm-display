import {
  pickText,
  renderRuleMarkupPlainText,
  type Npc,
  type TextLanguage,
} from "@dm-display/shared";
import type { RuleLookup } from "./ruleLookup";

export function matchesNpcQuery(npc: Npc, query: string, rl?: RuleLookup) {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  // A cited rule matches by its name in either language.
  const resolvers = (["fr", "en"] as const).map(
    (lang: TextLanguage) => (t: string, id: string) => {
      const name = rl?.get(t, id)?.entry.name;
      return name === undefined ? undefined : pickText(name, lang).text;
    },
  );
  const fields = [
    npc.name,
    npc.type,
    ...npc.skills.map((s) => s.name),
    ...npc.talents.flatMap((t) => [t.name, t.description]),
    ...npc.abilities.flatMap((a) => [a.name, a.description]),
    ...npc.weapons.flatMap((w) => [w.name, w.skill, ...w.qualities]),
  ];
  return fields.some((field) =>
    resolvers.some((resolve) =>
      renderRuleMarkupPlainText(field, resolve).toLowerCase().includes(needle),
    ),
  );
}
