import type { OfficialTalent } from "../types.ts";

/** Core Rulebook talents that belong to no tier (adversary rules, p. 132 of the English edition). */
export const CORE_ADVERSARY_TALENTS: readonly OfficialTalent[] = [
  {
    id: "adversary",
    tier: 1,
    activation: "passive",
    ranked: true,
    source: "core",
    name: { fr: "Adversité", en: "Adversary" },
    description: {
      fr: "Améliore 1 dé de difficulté de tous les tests de combat visant ce personnage par rang d’Adversité.",
      en: "Upgrade the difficulty of all combat checks targeting this character once per rank of Adversary.",
    },
  },
];
