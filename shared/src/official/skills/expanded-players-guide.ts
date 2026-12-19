import type { OfficialSkill } from "../types.ts";

/**
 * Expanded Player's Guide Skills (pp. 22 and 100 of the English edition). English only in
 * print: the French text is written for the app, with the Core Rulebook's terms.
 */
export const EXPANDED_PLAYERS_GUIDE_SKILLS: readonly OfficialSkill[] = [
  {
    id: "knowledge-supernatural",
    name: {
      fr: "Connaissance (Surnaturel)",
      en: "Knowledge (Supernatural)",
    },
    characteristic: "intellect",
    description: {
      fr: "Cette compétence représente la connaissance des forces étranges, mystérieuses, arcaniques et plus généralement surnaturelles qui existent dans l’univers. Si les règles de magie alternatives sont utilisées, elle remplace la compétence Connaissance générique pour déterminer l’ampleur de certains effets de sorts. Il s’agit d’une vaste connaissance des mystères arcaniques, des pouvoirs divins ou des forces primales surnaturelles de la nature. Ce savoir peut représenter des décennies de recherche magique, ou une étude approfondie des textes sacrés ou des principes sous-jacents du pouvoir naturel. Cette compétence doit être utilisée dans tout univers qui emploie les règles de magie.",
      en: "Knowledge (Supernatural) represents knowledge of strange, mysterious, arcane, and generally supernatural forces that exist in this setting. If you are using the alternate magic rules, then this skill, instead of the generic Knowledge skill, can also be used to determine the magnitude of some spell effects. This is a broad knowledge of the arcane mysteries, divine powers, or supernatural primal forces of nature. This knowledge may represent decades of magical research or a deep study of holy texts or of the underlying principles of natural power. You should use this skill in any setting that employs the magic rules.",
    },
    source: "expanded-players-guide",
  },
  {
    id: "knowledge-science",
    name: { fr: "Connaissance (Science)", en: "Knowledge (Science)" },
    characteristic: "intellect",
    description: {
      fr: "Cette compétence représente la connaissance des forces connaissables et compréhensibles qui régissent notre réalité. Elle représente aussi la science devenue folle, la science « démente » des médias populaires.",
      en: "Knowledge (Science) represents the knowledge of the knowable and understandable forces that govern our reality. However, it also represents science run amok, or the “mad” science of popular media.",
    },
    source: "expanded-players-guide",
  },
];
