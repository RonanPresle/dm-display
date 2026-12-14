import {
  bothTexts,
  pickText,
  renderRuleMarkupPlainText,
  type FreeText,
  type Npc,
  type TextLanguage,
} from "@dm-display/shared";
import { en, fr } from "../i18n/catalog";
import type { RuleLookup } from "./ruleLookup";
import { matchesSearch } from "./textSearch";

/** A reference by id searches by its name, or by the raw id when unknown. */
const named = (entry: { name: FreeText } | undefined, id: string): FreeText =>
  entry?.name ?? id;

/** The label of an adversary type, in both Languages. */
const typeLabels = (npc: Npc): FreeText => ({
  fr: fr.adversaryTypes[npc.type],
  en: en.adversaryTypes[npc.type],
});

/** Name, type label, skill names, talent names and notes, ability and weapon names. */
const searchedTexts = (npc: Npc, rl: RuleLookup): FreeText[] => [
  npc.name,
  typeLabels(npc),
  ...npc.skills.map((s) => named(rl.getSkill(s.id), s.id)),
  ...npc.talents.flatMap((t) => [
    named(rl.getTalent(t.id), t.id),
    ...(t.note === undefined ? [] : [t.note]),
  ]),
  ...npc.abilities.map((a) => a.name),
  ...npc.weapons.map((w) => w.name),
];

export function matchesNpcQuery(npc: Npc, query: string, rl: RuleLookup) {
  // A cited rule matches by its name in either language.
  const resolvers = (["fr", "en"] as const).map(
    (lang: TextLanguage) => (t: string, id: string) => {
      const name = rl.get(t, id)?.entry.name;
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
