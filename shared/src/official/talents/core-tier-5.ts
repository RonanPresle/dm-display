import type { OfficialTalent } from "../types.ts";

/** Core Rulebook tier 5 talents (p. 82 of the English edition). */
export const CORE_TIER_5_TALENTS: readonly OfficialTalent[] = [
  {
    id: "dedication",
    tier: 5,
    activation: "passive",
    ranked: true,
    source: "core",
    name: { fr: "Entraînement", en: "Dedication" },
    description: {
      fr: "Chaque rang d’Entraînement augmente de un l’une des caractéristiques du personnage, sans permettre de dépasser la limite de 5. Il est également impossible d’augmenter deux fois la même caractéristique grâce à l’Entraînement.\n\nCe talent convient à tous les univers.",
      en: "Each rank of Dedication increases one of your character’s characteristics by one. This talent cannot increase a characteristic above 5. You cannot increase the same characteristic with Dedication twice.\n\nYou should use this talent in all settings.",
    },
  },
  {
    id: "indomitable",
    tier: 5,
    activation: "active-incidental-out-of-turn",
    ranked: false,
    source: "core",
    name: { fr: "Irréductible", en: "Indomitable" },
    description: {
      fr: "Une fois par rencontre, quand le personnage devrait être neutralisé après avoir dépassé son seuil de blessure ou de stress, le joueur peut dépenser un Point Narratif pour utiliser ce talent. Le personnage ne sera neutralisé qu'à la fin de son prochain tour, et s'il réduit son nombre de points de stress ou de blessure pour qu’il soit inférieur à son seuil avant la fin de son prochain tour, il ne sera pas neutralisé.\n\nCe talent convient à tous les univers.",
      en: "Once per encounter, when your character would be incapacitated due to exceeding their wound or strain threshold, you may spend a Story Point to use this talent. Then, your character is not incapacitated until the end of their next turn. If your character reduces their strain or wounds to below their threshold before the end of their next turn, they are not incapacitated.\n\nYou should use this talent in all settings.",
    },
  },
  {
    id: "master",
    tier: 5,
    activation: "active-incidental",
    ranked: false,
    source: "core",
    name: { fr: "Expert", en: "Master" },
    description: {
      fr: "Quand le joueur achète ce talent pour son personnage, il choisit une compétence. Une fois par round, le personnage peut subir 2 points de stress pour utiliser ce talent et réduire de deux la difficulté du prochain test qu’il effectue utilisant cette compétence, jusqu’à Facile ([difficulté]) au minimum.\n\nCe talent convient à tous les univers.",
      en: "When you purchase this talent for your character, choose one skill. Once per round, your character may suffer 2 strain to use this talent to reduce the difficulty of the next check they make using that skill by two, to a minimum of Easy ([difficulty]).\n\nYou should use this talent in all settings.",
    },
  },
  {
    id: "overcharge-improved",
    tier: 5,
    activation: "passive",
    ranked: false,
    source: "core",
    name: { fr: "Surcharge (amélioré)", en: "Overcharge (Improved)" },
    description: {
      fr: "Le personnage doit avoir acheté le talent Surcharge au préalable. Quand il utilise le talent Surcharge, le personnage peut dépenser [avantage] [avantage] ou [triomphe] du test de Mécanique pour bénéficier immédiatement d’une action supplémentaire. Ce talent n’est applicable qu’une fois par test.\n\nCe talent doit être utilisé dans les univers de science-fiction et space opera.",
      en: "Your character must have purchased the Overcharge talent to benefit from this talent. When using the Overcharge talent, your character may spend [advantage] [advantage] or [triumph] from the Mechanics check to immediately take one additional action. This talent can only be used once per check.\n\nYou should use this talent in the science fiction and space opera settings.",
    },
  },
  {
    id: "ruinous-repartee",
    tier: 5,
    activation: "active-action",
    ranked: false,
    source: "core",
    name: { fr: "Réplique cassante", en: "Ruinous Repartee" },
    description: {
      fr: "Une fois par rencontre, le personnage peut utiliser ce talent pour effectuer un test opposé de Charme ou Coercition contre Sang-froid visant un personnage qui se trouve à portée moyenne (ou assez proche pour l’entendre). En cas de succès, la cible subit un nombre de points de stress égal au double de la Présence du personnage, plus un point de stress supplémentaire par [succès]. Le personnage récupère autant de points de stress qu’il en a fait subir à sa cible.\n\nSi la cible est neutralisée grâce à ce talent, elle peut fuir les lieux, honteuse, se recroqueviller pour pleurer ou se jeter, furieuse, sur le personnage, selon la préférence du MJ et la nature des propos tenus par le personnage.\n\nCe talent convient à tous les univers.",
      en: "Once per encounter, your character may use this talent to make an opposed Charm or Coercion versus Discipline check targeting one character within medium range (or within earshot). If successful, the target suffers strain equal to twice your character’s Presence, plus one additional strain per [success]. Your character heals strain equal to the strain inflicted.\n\nIf incapacitated due to this talent, the target could flee the scene in shame, collapse in a dejected heap, or throw themself at your character in fury, depending on your GM and the nature of your character’s witty barbs.\n\nYou should use this talent in all settings.",
    },
  },
];
