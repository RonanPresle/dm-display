import {
  bothTexts,
  pickText,
  renderRuleMarkupPlainText,
  type FreeText,
  type Npc,
  type TextLanguage,
} from "@dm-display/shared";
import type { RuleLookup } from "./ruleLookup";
import { matchesSearch } from "./textSearch";

const searchedTexts = (npc: Npc): FreeText[] => [
  npc.name,
  npc.type,
  ...npc.skills.map((s) => s.name),
  ...npc.talents.flatMap((t) => [t.name, t.description]),
  ...npc.abilities.flatMap((a) => [a.name, a.description]),
  ...npc.weapons.flatMap((w) => [w.name, w.skill, ...w.qualities]),
];

export function matchesNpcQuery(npc: Npc, query: string, rl?: RuleLookup) {
  // A cited rule matches by its name in either language.
  const resolvers = (["fr", "en"] as const).map(
    (lang: TextLanguage) => (t: string, id: string) => {
      const name = rl?.get(t, id)?.entry.name;
      return name === undefined ? undefined : pickText(name, lang).text;
    },
  );
  const shown = searchedTexts(npc).flatMap((text) =>
    bothTexts(text).flatMap((s) =>
      resolvers.map((resolve) => renderRuleMarkupPlainText(s, resolve)),
    ),
  );
  return matchesSearch(query, shown);
}
