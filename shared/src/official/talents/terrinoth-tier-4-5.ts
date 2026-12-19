import type { OfficialTalent } from "../types.ts";

/** Realms of Terrinoth tier 4 and 5 talents (French edition, printed pp. 90-91; the English text follows the Genesys Talents Expanded wording). */
export const TERRINOTH_TIER_4_5_TALENTS: readonly OfficialTalent[] = [
  {
    id: "back-to-back",
    tier: 4,
    activation: "passive",
    ranked: false,
    source: "realms-of-terrinoth",
    name: { fr: "Dos à dos", en: "Back-to-Back" },
    description: {
      fr: "Tant qu’il est au contact avec un ou plusieurs alliés, votre personnage et ces alliés ajoutent [fortune] à leurs tests de combat. Si un ou plusieurs de ces alliés possèdent également le talent Dos à dos, cet effet se cumule jusqu’à un maximum de [fortune] [fortune].",
      en: "While engaged with one or more allies, your character and allies they are engaged with add [boost] to combat checks. If one or more allies engaged with your character also have Back-to-Back, the effects are cumulative to a maximum of [boost][boost].",
    },
  },
  {
    id: "unrelenting",
    tier: 4,
    activation: "active-incidental",
    ranked: false,
    source: "realms-of-terrinoth",
    name: { fr: "Implacable", en: "Unrelenting" },
    description: {
      fr: "Une fois par round, après avoir résolu un test de combat de Pugilat, de Corps à corps (armes légères) ou de Corps à corps (armes lourdes) réussi, votre personnage peut subir 4 points de stress pour utiliser ce talent afin d’effectuer une attaque de Corps à corps supplémentaire sur la même cible au prix d’une broutille. Améliorez 1 dé de difficulté du test de combat si cette attaque utilise une seconde arme, ou 2 dés de difficulté si elle utilise la même arme.",
      en: "Once per round after resolving a successful Brawl, Melee (Light), or Melee (Heavy) combat check, your character may suffer 4 strain to use this talent to make an additional melee attack as an incidental against the same target. Increase the difficulty of the combat check by one if this attack uses a second weapon, or by two if the attack uses the same weapon.",
    },
  },
  {
    id: "venom-soaked-blade",
    tier: 4,
    activation: "passive",
    ranked: false,
    source: "realms-of-terrinoth",
    name: { fr: "Lame enduite de venin", en: "Venom-Soaked Blade" },
    description: {
      fr: "Quand il effectue un test de combat au Corps à corps (armes légères) en utilisant une arme empoisonnée, votre personnage traite cette arme comme si elle était dotée de l’attribut Incendiaire 2.",
      en: "When making a Melee (Light) combat check using a poisoned weapon, your character treats it as possessing the Burn 2 item quality.",
    },
  },
  {
    id: "death-rage",
    tier: 4,
    activation: "passive",
    ranked: false,
    source: "realms-of-terrinoth",
    name: { fr: "Rage meurtrière", en: "Death Rage" },
    description: {
      fr: "Votre personnage ajoute +2 dégâts aux attaques de Corps à corps pour chaque blessure critique dont il souffre actuellement. (Le MJ peut éga- lement imposer des malus supplémentaires aux tests de compétence sociale effectués par votre personnage si celui-ci souffre de blessures critiques dues à son comportement irréfléchi.)",
      en: "Your character adds +2 damage to melee attacks for each Critical Injury they are currently suffering. (Your GM may also impost additional penalties on social skill checks your character makes if they are suffering Critical Injuries due to their frenzied behavior.)",
    },
  },
  {
    id: "signature-spell-improved",
    tier: 4,
    activation: "passive",
    ranked: false,
    source: "realms-of-terrinoth",
    name: {
      fr: "Sort de prédilection (amélioré)",
      en: "Signature Spell (Improved)",
    },
    description: {
      fr: "Votre personnage doit avoir acheté le talent Sort de prédilection au préa- lable pour bénéficier de ce talent. Quand votre personnage lance son sort de prédilection, dégradez 2 dés de difficulté du test au lieu d’un seul.",
      en: "Your character must have purchased the Signature Spell talent to benefit from this talent. When your character casts their signature spell, reduce the difficulty of the check by two instead of one.",
    },
  },
  {
    id: "conduit",
    tier: 4,
    activation: "active-maneuver",
    ranked: false,
    source: "realms-of-terrinoth",
    name: { fr: "Vaisseau", en: "Conduit" },
    description: {
      fr: "Une fois par rencontre, votre personnage peut dépenser un Point Narratif pour effectuer une action magique au prix d’une manœuvre.",
      en: "Once per encounter, your character may spend a Story Point to perform a magic action as a maneuver.",
    },
  },
  {
    id: "crushing-blow",
    tier: 5,
    activation: "active-incidental",
    ranked: false,
    source: "realms-of-terrinoth",
    name: { fr: "Coup écrasant", en: "Crushing Blow" },
    description: {
      fr: "Une fois par session, après avoir effectué un test d’attaque de Corps à corps, mais avant de l’avoir résolu, votre personnage peut subir 4 points de stress pour utiliser ce talent. Tant qu’il résout le test, l’arme gagne les attributs Brèche 1 et Renversement, et détruit un objet manié par la cible qui n’est pas doté de l’attribut Résistance Accrue.",
      en: "Once per session after rolling a melee attack but before resolving the check, your character may suffer 4 strain to use this talent. While resolving the check, the weapon gains the Breach 1 and Knockdown item qualities and destroys one item the target is wielding that does not have the Reinforced quality.",
    },
  },
  {
    id: "retribution",
    tier: 5,
    activation: "active-incidental-out-of-turn",
    ranked: false,
    source: "realms-of-terrinoth",
    name: { fr: "Châtiment !", en: "Retribution" },
    description: {
      fr: "Une fois par round, quand un adversaire attaque un allié à portée moyenne, votre personnage peut dépenser un Point Narratif pour uti- liser ce talent et toucher automatiquement cet ennemi une fois, avec une arme que votre personnage manie, si l’ennemi est à sa portée. Le coup inflige les dégâts de base de l’arme, plus tout autre dégât dû aux talents ou aux aptitudes applicables.",
      en: "Once per round when an adversary attacks an ally within medium range, your character may spend one Story Point to use this talent to automatically hit that enemy once with a weapon your character is wielding, if the enemy is within the weapon’s range. The hit deals the weapon’s base damage, plus any damage from applicable talents or abilities.",
    },
  },
  {
    id: "lets-talk-this-over",
    tier: 5,
    activation: "active-incidental-out-of-turn",
    ranked: false,
    source: "realms-of-terrinoth",
    name: { fr: "Et si on en discutait ?", en: "Let’s Talk This Over" },
    description: {
      fr: "Une fois par session de jeu, quand une rencontre de combat contre un ou plusieurs êtres doués d’intelligence est sur le point de débuter, votre personnage effectue un test de Charme Intimidant ([difficulté] [difficulté] [difficulté] [difficulté]). Si le test est réussi, la rencontre de combat se transforme en rencontre sociale, où les PJ tentent de convaincre leurs adversaires de reculer, d’adhérer à leur point de vue ou d’accepter un compromis. Le MJ a le mot de la fin quant à la façon dont la situation est résolue sans faire usage de la violence (ou la façon dont la rencontre de combat évolue si le test du personnage échoue).",
      en: "Once per game session, when a combat encounter against one or more sentient beings is about to begin, the character makes a Daunting ([difficulty][difficulty][difficulty][difficulty]) Charm check. If successful, the combat encounter instead becomes a social encounter, with the PCs attempting to convince their opposition to back down, come around to their viewpoint, or accept a compromise. The GM is the final arbiter of how the situation resolves without violence (or how the combat encounter continues if the character’s check is unsuccessful).",
    },
  },
  {
    id: "zealous-fire",
    tier: 5,
    activation: "passive",
    ranked: false,
    source: "realms-of-terrinoth",
    name: { fr: "Feu sacré", en: "Zealous Fire" },
    description: {
      fr: "À chaque fois que le MJ dépense un Point Narratif, votre personnage élimine 2 points de stress.",
      en: "Each time your Game Master spends a Story Point, your character heals 2 strain.",
    },
  },
  {
    id: "whirlwind",
    tier: 5,
    activation: "active-action",
    ranked: false,
    source: "realms-of-terrinoth",
    name: { fr: "Tourbillon", en: "Whirlwind" },
    description: {
      fr: "Votre personnage peut subir 4 points de stress pour utiliser ce talent afin d’effectuer une attaque de Pugilat, de Corps à corps (armes légères) ou de Corps à corps (armes lourdes) contre l’adversaire au contact le plus difficile à toucher (selon ce que décidera le MJ), en améliorant 1 dé de difficulté. Si le test de combat est réussi, chaque adversaire au contact avec votre personnage subit un coup à cause de cette attaque, qui inflige les dégâts de base plus un nombre de dégâts égal au nombre total de [succès] générés par le test.",
      en: "Your character may suffer 4 strain to use this talent to make a Brawl, Melee (Light), or Melee (Heavy) attack against the engaged adversary who is hardest to hit (as determined by the GM), increasing the difficulty by one. If the combat check succeeds, each adversary engaged with the character suffers one hit from the attack, that deals base damage plus damage equal to the total [success] scored on the check.",
    },
  },
];
