import type { OfficialCriticalInjury } from "../types.ts";

/**
 * Core Rulebook Critical Injury table (Table I.6-10, p. 115 of the English
 * edition, p. 115 of the French one). Dice glyphs are written as words; the
 * names of states are References. The last row has no `max` and no severity.
 */
export const OFFICIAL_CRITICAL_INJURIES: readonly OfficialCriticalInjury[] = [
  {
    min: 1,
    max: 5,
    name: { fr: "Petite entaille", en: "Minor Nick" },
    description: {
      fr: "La cible subit 1 point de stress.",
      en: "The target suffers 1 strain.",
    },
    severity: "easy",
    source: "core",
  },
  {
    min: 6,
    max: 10,
    name: { fr: "Ralentissement", en: "Slowed Down" },
    description: {
      fr: "La cible ne pourra agir à son prochain tour que durant le dernier créneau d’initiative allié.",
      en: "The target can only act during the last allied Initiative slot on their next turn.",
    },
    severity: "easy",
    source: "core",
  },
  {
    min: 11,
    max: 15,
    name: { fr: "Choc", en: "Sudden Jolt" },
    description: {
      fr: "La cible lâche ce qu’elle tient.",
      en: "The target drops whatever is in hand.",
    },
    severity: "easy",
    source: "core",
  },
  {
    min: 16,
    max: 20,
    name: { fr: "Distraction", en: "Distracted" },
    description: {
      fr: "La cible ne peut exécuter de manœuvre gratuite à son prochain tour.",
      en: "The target cannot perform a free maneuver during their next turn.",
    },
    severity: "easy",
    source: "core",
  },
  {
    min: 21,
    max: 25,
    name: { fr: "Déséquilibre", en: "Off-Balance" },
    description: {
      fr: "La cible ajoute un dé de malus à son prochain test de compétence.",
      en: "Add a setback die to the target’s next skill check.",
    },
    severity: "easy",
    source: "core",
  },
  {
    min: 26,
    max: 30,
    name: { fr: "Blessure accablante", en: "Discouraging Wound" },
    description: {
      fr: "La cible déplace un Point Narratif de la réserve des joueurs vers celle du MJ (ou l’inverse, si la cible est un PNJ).",
      en: "Move one player pool Story Point to the Game Master pool (reverse if NPC).",
    },
    severity: "easy",
    source: "core",
  },
  {
    min: 31,
    max: 35,
    name: { fr: "Étourdissement", en: "Stunned" },
    description: {
      fr: "La cible est [[states:staggered|sonnée]] jusqu’à la fin de son prochain tour.",
      en: "The target is [[states:staggered|staggered]] until the end of their next turn.",
    },
    severity: "easy",
    source: "core",
  },
  {
    min: 36,
    max: 40,
    name: { fr: "Piqûre", en: "Stinger" },
    description: {
      fr: "La cible ajoute 1 dé de difficulté à son prochain test.",
      en: "Increase the difficulty of the target’s next check by one.",
    },
    severity: "easy",
    source: "core",
  },
  {
    min: 41,
    max: 45,
    name: { fr: "Renversement", en: "Bowled Over" },
    description: {
      fr: "La cible se retrouve à terre et subit 1 point de stress.",
      en: "The target is knocked prone and suffers 1 strain.",
    },
    severity: "average",
    source: "core",
  },
  {
    min: 46,
    max: 50,
    name: { fr: "Mal de crâne", en: "Head Ringer" },
    description: {
      fr: "La cible ajoute 1 dé de difficulté à tous ses tests d’Intelligence et de Ruse jusqu’à la guérison de la blessure critique.",
      en: "The target increases the difficulty of all Intellect and Cunning checks by one until this Critical Injury is healed.",
    },
    severity: "average",
    source: "core",
  },
  {
    min: 51,
    max: 55,
    name: { fr: "Blessure effroyable", en: "Fearsome Wound" },
    description: {
      fr: "La cible ajoute 1 dé de difficulté à tous ses tests de Présence et de Volonté jusqu’à la guérison de la blessure critique.",
      en: "The target increases the difficulty of all Presence and Willpower checks by one until this Critical Injury is healed.",
    },
    severity: "average",
    source: "core",
  },
  {
    min: 56,
    max: 60,
    name: { fr: "Blessure lancinante", en: "Agonizing Wound" },
    description: {
      fr: "La cible ajoute 1 dé de difficulté à tous ses tests de Vigueur et d’Agilité jusqu’à la guérison de la blessure critique.",
      en: "The target increases the difficulty of all Brawn and Agility checks by one until this Critical Injury is healed.",
    },
    severity: "average",
    source: "core",
  },
  {
    min: 61,
    max: 65,
    name: { fr: "Hébétement", en: "Slightly Dazed" },
    description: {
      fr: "La cible est [[states:disoriented|désorientée]] jusqu’à la guérison de la blessure critique.",
      en: "The target is [[states:disoriented|disoriented]] until this Critical Injury is healed.",
    },
    severity: "average",
    source: "core",
  },
  {
    min: 66,
    max: 70,
    name: { fr: "Confusion", en: "Scattered Senses" },
    description: {
      fr: "La cible retire tous les dés de malus de ses tests de compétence jusqu’à la guérison de la blessure critique.",
      en: "The target removes all setback dice from skill checks until this Critical Injury is healed.",
    },
    severity: "average",
    source: "core",
  },
  {
    min: 71,
    max: 75,
    name: { fr: "Paralysé", en: "Hamstrung" },
    description: {
      fr: "La cible perd sa manœuvre gratuite jusqu’à la guérison de la blessure critique.",
      en: "The target loses their free maneuver until this Critical Injury is healed.",
    },
    severity: "average",
    source: "core",
  },
  {
    min: 76,
    max: 80,
    name: { fr: "Aux abois", en: "Overpowered" },
    description: {
      fr: "La cible ouvre sa garde, offrant aussitôt à l’attaquant une attaque gratuite contre elle avec la même réserve de dés que l’attaque responsable.",
      en: "The target leaves themself open, and the attacker may immediately attempt another attack against them as an incidental, using the exact same pool as the original attack.",
    },
    severity: "average",
    source: "core",
  },
  {
    min: 81,
    max: 85,
    name: { fr: "Hors d’haleine", en: "Winded" },
    description: {
      fr: "La cible ne peut s’infliger volontairement du stress pour activer une aptitude ou bénéficier de manœuvres supplémentaires jusqu’à la guérison de la blessure critique.",
      en: "The target cannot voluntarily suffer strain to activate any abilities or gain additional maneuvers until this Critical Injury is healed.",
    },
    severity: "average",
    source: "core",
  },
  {
    min: 86,
    max: 90,
    name: { fr: "Compromis", en: "Compromised" },
    description: {
      fr: "La cible ajoute 1 dé de difficulté à tous ses tests de compétence jusqu’à la guérison de la blessure critique.",
      en: "Increase difficulty of all skill checks by one until this Critical Injury is healed.",
    },
    severity: "average",
    source: "core",
  },
  {
    min: 91,
    max: 95,
    name: { fr: "Exténuation", en: "At the Brink" },
    description: {
      fr: "La cible subit 2 points de stress chaque fois qu’elle exécute une action jusqu’à la guérison de la blessure critique.",
      en: "The target suffers 2 strain each time they perform an action until this Critical Injury is healed.",
    },
    severity: "hard",
    source: "core",
  },
  {
    min: 96,
    max: 100,
    name: { fr: "Infirmité", en: "Crippled" },
    description: {
      fr: "L’un des membres de la cible (choisi par le MJ) est infirme jusqu’à la guérison de la blessure critique. La cible ajoute 1 dé de difficulté à tous les tests faisant intervenir ce membre.",
      en: "One of the target’s limbs (selected by the GM) is impaired until this Critical Injury is healed. Increase difficulty of all checks that require use of that limb by one.",
    },
    severity: "hard",
    source: "core",
  },
  {
    min: 101,
    max: 105,
    name: { fr: "Mutilation", en: "Maimed" },
    description: {
      fr: "La cible perd définitivement l’un de ses membres (choisi par le MJ). À moins qu’elle ne dispose d’une prothèse cybernétique, elle ne pourra plus exécuter d’action faisant intervenir ce membre. Toutes ses autres actions reçoivent un dé de malus jusqu’à la guérison de la blessure critique.",
      en: "One of the target’s limbs (selected by the GM) is permanently lost. Unless the target has a cybernetic or prosthetic replacement, the target cannot perform actions that would require the use of that limb. All other actions gain a setback die until this Critical Injury is healed.",
    },
    severity: "hard",
    source: "core",
  },
  {
    min: 106,
    max: 110,
    name: { fr: "Blessure épouvantable", en: "Horrific Injury" },
    description: {
      fr: "Le joueur lance 1d10 pour désigner l’une des caractéristiques de la cible : 1-3 pour Vigueur, 4-6 pour Agilité, 7 pour Intelligence, 8 pour Ruse, 9 pour Présence, 10 pour Volonté. Tant que cette blessure critique n’a pas été soignée, la caractéristique en question est réduite d’un point.",
      en: "Roll 1d10 to determine which of the target’s characteristics is affected: 1–3 for Brawn, 4–6 for Agility, 7 for Intellect, 8 for Cunning, 9 for Presence, 10 for Willpower. Until this Critical Injury is healed, treat that characteristic as one point lower.",
    },
    severity: "hard",
    source: "core",
  },
  {
    min: 111,
    max: 115,
    name: { fr: "Invalidité", en: "Temporarily Disabled" },
    description: {
      fr: "La cible est [[states:immobilized|immobilisée]] jusqu’à la guérison de la blessure critique.",
      en: "The target is [[states:immobilized|immobilized]] until this Critical Injury is healed.",
    },
    severity: "hard",
    source: "core",
  },
  {
    min: 116,
    max: 120,
    name: { fr: "Aveuglé", en: "Blinded" },
    description: {
      fr: "La cible est privée de la vue. Améliorer 2 dés de difficulté sur tous les tests et 3 dés de difficulté pour les tests de Perception et Vigilance, jusqu’à la guérison de la blessure critique.",
      en: "The target can no longer see. Upgrade the difficulty of all checks twice, and upgrade the difficulty of Perception and Vigilance checks three times, until this Critical Injury is healed.",
    },
    severity: "hard",
    source: "core",
  },
  {
    min: 121,
    max: 125,
    name: { fr: "Perte de connaissance", en: "Knocked Senseless" },
    description: {
      fr: "La cible est [[states:staggered|sonnée]] jusqu’à la guérison de la blessure critique.",
      en: "The target is [[states:staggered|staggered]] until this Critical Injury is healed.",
    },
    severity: "hard",
    source: "core",
  },
  {
    min: 126,
    max: 130,
    name: { fr: "Blessure de cauchemar", en: "Gruesome Injury" },
    description: {
      fr: "Le joueur lance 1d10 pour désigner l’une des caractéristiques de la cible : 1-3 pour Vigueur, 4-6 pour Agilité, 7 pour Intelligence, 8 pour Ruse, 9 pour Présence, 10 pour Volonté. Réduire d’un point la caractéristique en question, de façon permanente (conserver un minimum de 1).",
      en: "Roll 1d10 to determine which of the target’s characteristics is affected: 1–3 for Brawn, 4–6 for Agility, 7 for Intellect, 8 for Cunning, 9 for Presence, 10 for Willpower. That characteristic is permanently reduced by one, to a minimum of 1.",
    },
    severity: "daunting",
    source: "core",
  },
  {
    min: 131,
    max: 140,
    name: { fr: "Hémorragie", en: "Bleeding Out" },
    description: {
      fr: "Jusqu’à la guérison de la blessure critique, à chaque round, la cible subit 1 blessure et 1 point de stress au début de son tour. Elle subit une blessure critique par tranche de 5 blessures reçues au-delà de son seuil de blessure. Le joueur lance alors les dés et consulte ce tableau : si par ce biais elle retombe sur ce résultat, il relance les dés.",
      en: "Until this Critical Injury is healed, every round, the target suffers 1 wound and 1 strain at the beginning of their turn. For every 5 wounds they suffer beyond their wound threshold, they suffer one additional Critical Injury. Roll on the chart, suffering the injury (if they suffer this result a second time due to this, roll again).",
    },
    severity: "daunting",
    source: "core",
  },
  {
    min: 141,
    max: 150,
    name: { fr: "La Fin est proche", en: "The End Is Nigh" },
    description: {
      fr: "La cible va mourir après le dernier créneau d’initiative du prochain round sauf la guérison de la blessure critique.",
      en: "The target dies after the last Initiative slot during the next round unless this Critical Injury is healed.",
    },
    severity: "daunting",
    source: "core",
  },
  {
    min: 151,
    name: { fr: "Mort", en: "Dead" },
    description: {
      fr: "Décès irréversible.",
      en: "Complete, obliterated death.",
    },
    source: "core",
  },
];
