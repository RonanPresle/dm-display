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

/** A reference by id searches by its name, or by the raw id when unknown. */
const named = (entry: { name: FreeText } | undefined, id: string): FreeText =>
  entry?.name ?? id;

const searchedTexts = (npc: Npc, rl?: RuleLookup): FreeText[] => [
  npc.name,
  npc.type,
  ...npc.skills.map((s) => named(rl?.getSkill?.(s.id), s.id)),
  ...npc.talents.flatMap((t) => {
    const known = rl?.getTalent?.(t.id);
    return [
      named(known, t.id),
      ...(known ? [known.description] : []),
      ...(t.note === undefined ? [] : [t.note]),
    ];
  }),
  ...npc.abilities.flatMap((a) => [a.name, a.description]),
  ...npc.weapons.flatMap((w) => [
    w.name,
    named(rl?.getSkill?.(w.skill), w.skill),
    ...w.qualities.map((q) => named(rl?.get("qualities", q.id)?.entry, q.id)),
  ]),
];

export function matchesNpcQuery(npc: Npc, query: string, rl?: RuleLookup) {
  // A cited rule matches by its name in either language.
  const resolvers = (["fr", "en"] as const).map(
    (lang: TextLanguage) => (t: string, id: string) => {
      const name = rl?.get(t, id)?.entry.name;
      return name === undefined ? undefined : pickText(name, lang).text;
    },
  );
  const shown = searchedTexts(npc, rl).flatMap((text) =>
    bothTexts(text).flatMap((s) =>
      resolvers.map((resolve) => renderRuleMarkupPlainText(s, resolve)),
    ),
  );
  return matchesSearch(query, shown);
}
