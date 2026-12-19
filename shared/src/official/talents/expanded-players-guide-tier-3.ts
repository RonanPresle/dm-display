import type { OfficialTalent } from "../types.ts";

/** Expanded Player's Guide tier 3 talents: the magic talents (pp. 96-97 of the English edition). */
export const EXPANDED_PLAYERS_GUIDE_TIER_3_TALENTS: readonly OfficialTalent[] =
  [
    {
      id: "druid",
      tier: 3,
      activation: "passive",
      ranked: false,
      source: "expanded-players-guide",
      name: { fr: "Druide", en: "Druid" },
      description: {
        fr: "Quand le personnage lance un sort d’invocation avec la compétence Origines, il ajoute toujours l’effet Invocation d’allié sans augmenter la difficulté, et il doit toujours invoquer un animal vivant (comme ceux qui commencent à la page 86). L’animal reste pendant toute la durée de la rencontre, même si le personnage n’utilise pas de manœuvre de concentration pour maintenir le sort. À la discrétion du MJ, l’animal peut déjà se trouver à proximité plutôt que d’avoir surgi de nulle part. De même, à la fin de la rencontre, l’animal peut retrouver son comportement naturel au lieu de disparaître.",
        en: "When your character casts a Conjure spell using the Primal skill, they always add the Summon Ally effect without increasing the difficulty, and they must always summon a living animal (such as those starting on page 86). The animal remains for the duration of the encounter even if your character does not use a concentrate maneuver to maintain the spell. At your GM’s discretion, the animal may have already been nearby rather than summoned from thin air. Likewise, at the end of the encounter, the animal may revert back to its natural behavior instead of vanishing.",
      },
    },
    {
      id: "elementalist-improved",
      tier: 3,
      activation: "passive",
      ranked: false,
      source: "expanded-players-guide",
      name: { fr: "Élémentaliste (amélioré)", en: "Elementalist (Improved)" },
      description: {
        fr: "Le personnage doit avoir acheté le talent Élémentaliste pour bénéficier de celui-ci. Quand il l’achète, il obtient l’une des capacités suivantes, selon l’élément qu’il a choisi en achetant Élémentaliste : il ne peut être ni mis à terre ni sonné (terre), il ne peut pas être immobilisé et peut respirer sous l’eau (eau), il ne peut pas être désorienté et peut voler en suivant les règles de vol stationnaire de l’encadré sur le vol, page 100 du Livre de base Genesys (air), ou il est immunisé contre le feu, y compris les dégâts des attaques dotées de l’attribut Incendiaire et des autres attaques à base de feu (feu).",
        en: "Your character must have purchased the Elementalist talent to benefit from this talent. When your character purchases this talent, they gain one of the following abilities based on the element they selected when they purchased Elementalist: they cannot be knocked prone or staggered (earth), they cannot be immobilized and can breathe underwater (water), they cannot be disoriented and can fly using the hovering guidelines in the Flying sidebar on page 100 of the Genesys Core Rulebook (air), or they are immune to fire—including ignoring damage from attacks with the Burn item quality and from other fire-based attacks (fire).",
      },
    },
    {
      id: "ensorcelled-supreme",
      tier: 3,
      activation: "active-incidental",
      ranked: false,
      source: "expanded-players-guide",
      name: { fr: "Ensorcelé (suprême)", en: "Ensorcelled (Supreme)" },
      description: {
        fr: "Le personnage doit avoir acheté le talent Ensorcelé (amélioré) pour bénéficier de celui-ci. S’il possède au moins trois rangs dans une compétence de magie, une fois par session, il peut utiliser ce talent pour forcer tous ses ennemis à portée moyenne à effectuer un test Difficile ([difficulté] [difficulté] [difficulté]) de Sang-froid, en tant qu’incident hors de son tour. En cas d’échec, ils doivent dépenser toutes leurs manœuvres disponibles pour s’éloigner du personnage, et ils subissent 5 points de stress, plus 1 point de stress supplémentaire par [menace] (si le groupe utilise les règles optionnelles sur la Peur, page 243 du Livre de base, cela peut être traité comme un test de peur).\n\nLa forme que prend cette révélation dépend de vous, avec l’accord du MJ, mais elle doit reposer sur la compétence de magie du personnage et sur l’amélioration qu’il possède grâce au talent Ensorcelé (amélioré). Quelques possibilités : des ailes dorées de lumière qui poussent, des cornes démoniaques et des yeux rouges luisants qui apparaissent, une ascension sur une tornade, une transformation en silhouette d’ombre pure ou en immense humanoïde arborescent.",
        en: "Your character must have purchased the Improved Ensorcelled talent to benefit from this talent. If your character has at least three ranks in a magic skill, once per session they may use this talent to force all enemies within medium range to make a Hard ([difficulty] [difficulty] [difficulty]) Discipline check as an out-of-turn incidental. If they fail, they must spend all available maneuvers moving away from your character, and they suffer 5 strain, plus 1 additional strain per [threat] (if your group is using the optional Fear rules on page 243 of the Core Rulebook, this can be treated as a fear check).\n\nWhat form this reveal takes is up to you, with your GM’s approval, but is should be based on your character’s magic skill and the enhancement they possess from the Improved Ensorcelled talent. Some possibilities include growing golden wings of light, manifesting demonic horns and glowing red eyes, rising into the air on a tornado, becoming a figure of pure shadow, or transforming into a massive treelike humanoid.",
      },
    },
    {
      id: "explosive-casting",
      tier: 3,
      activation: "active-incidental",
      ranked: false,
      source: "expanded-players-guide",
      name: { fr: "Incantation explosive", en: "Explosive Casting" },
      description: {
        fr: "Quand le personnage lance un sort d’attaque, il considère que l’attribut Souffle du sort a une valeur égale à deux fois les rangs de Connaissance du personnage (au lieu de ses rangs de Connaissance). Quand le personnage lance un sort d’attaque avec l’effet Souffle, le joueur peut dépenser un point d’Histoire pour utiliser ce talent et déclencher l’attribut Souffle du sort, au lieu de dépenser [avantage] (même si l’attaque rate).",
        en: "When your character casts an attack spell, they treat the spell’s Blast quality as having a rating equal to twice your character’s ranks in Knowledge (instead of their ranks in Knowledge). When your character casts an Attack spell with the Blast effect, you may spend one Story Point to use this talent to trigger the spell’s Blast quality, instead of spending [advantage] (even if the attack misses).",
      },
    },
    {
      id: "face-of-the-wild",
      tier: 3,
      activation: "active-incidental",
      ranked: false,
      source: "expanded-players-guide",
      name: { fr: "Visage de la nature", en: "Face of the Wild" },
      description: {
        fr: "Quand le personnage lance sur lui-même un sort de transformation avec la compétence Origines, le joueur peut dépenser un point d’Histoire pour qu’il utilise ce talent afin de maintenir les effets du sort jusqu’à la fin de la rencontre, sans effectuer de manœuvres de concentration.",
        en: "When your character casts a transform spell on themself using the Primal skill, you may spend a Story Point to have them use this talent to maintain the effects of the spell until the end of the encounter, without performing concentrate maneuvers.",
      },
    },
    {
      id: "innate-focus",
      tier: 3,
      activation: "active-incidental",
      ranked: false,
      source: "expanded-players-guide",
      name: { fr: "Concentration innée", en: "Innate Focus" },
      description: {
        fr: "Tant qu’il n’utilise pas d’accessoire magique, le personnage augmente de deux les dégâts de base de tous les sorts d’attaque qu’il lance. De plus, quand il lance un sort sans accessoire magique, le personnage peut utiliser ce talent pour réduire d’un la difficulté du test. Dans ce cas, il augmente d’un le stress subi pour lancer le sort.",
        en: "While not using a magic implement, your character increases the base damage of all Attack spells they cast by two. In addition, when casting a spell while not using a magic implement, your character may use this talent to decrease the difficulty of the check by one. If they do so, they increase the strain suffered for casting the spell by one.",
      },
    },
    {
      id: "master-of-illusion",
      tier: 3,
      activation: "active-incidental",
      ranked: false,
      source: "expanded-players-guide",
      name: { fr: "Maître de l’illusion", en: "Master of Illusion" },
      description: {
        fr: "Après que le personnage a réussi un sort de dissimulation pour créer une illusion, le joueur peut dépenser un point d’Histoire pour qu’il utilise ce talent afin que l’illusion dure jusqu’à la fin de la rencontre, sans effectuer de manœuvres de concentration, et sans qu’il ait besoin de rester à portée du sort après l’avoir lancé. Le joueur peut dépenser deux points d’Histoire pour que l’illusion dure jusqu’à la fin de la session.",
        en: "After your character makes a successful Mask spell to create an illusion, you may spend a Story Point to have your character use this talent to make the illusion last until the end of the encounter, without performing concentrate maneuvers, and not need to remain within the spell’s range after being cast. You may spend two Story Points to make the illusion last until the end of the session instead.",
      },
    },
  ];
