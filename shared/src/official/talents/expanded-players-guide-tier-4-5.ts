import type { OfficialTalent } from "../types.ts";

/** Expanded Player's Guide tier 4 and 5 talents (magic talents, pp. 97-98 of the English edition). */
export const EXPANDED_PLAYERS_GUIDE_TIER_4_5_TALENTS: readonly OfficialTalent[] =
  [
    {
      id: "elementalist-supreme",
      tier: 4,
      activation: "active-incidental",
      ranked: false,
      source: "expanded-players-guide",
      name: { fr: "Élémentaliste (Suprême)", en: "Elementalist (Supreme)" },
      description: {
        fr: "Le personnage doit avoir acquis le talent Élémentaliste (Amélioré) pour bénéficier de celui-ci. Quand le personnage lance un sort d’augmentation, de barrière ou de transformation, il peut utiliser ce talent pour que les cibles du sort obtiennent, pour la durée du sort, la capacité que le personnage a obtenue en acquérant Élémentaliste (Amélioré) pour ce sort.",
        en: "Your character must have purchased the Improved Elementalist talent to benefit from this talent. When your character casts an augment, barrier, or transform spell, they may use this talent to choose to have the targets of the spell gain the ability your character gained when they purchased Improved Elementalist for the spell’s duration.",
      },
    },
    {
      id: "flicker-step",
      tier: 4,
      activation: "active-incidental",
      ranked: false,
      source: "expanded-players-guide",
      name: { fr: "Pas vacillant", en: "Flicker Step" },
      description: {
        fr: "Quand le personnage lance un sort en utilisant la compétence Arcanes, il peut utiliser ce talent pour dépenser [avantage] [avantage] [avantage] ou [triomphe] afin de disparaître instantanément et de réapparaître à n’importe quel endroit à portée longue.",
        en: "When your character casts a spell using the Arcana skill, they may use this talent to spend [advantage] [advantage] [advantage] or [triumph] to instantly vanish and reappear at any location within long range.",
      },
    },
    {
      id: "masterful-casting",
      tier: 4,
      activation: "active-incidental",
      ranked: false,
      source: "expanded-players-guide",
      name: { fr: "Incantation magistrale", en: "Masterful Casting" },
      description: {
        fr: "Quand le personnage lance un sort, il peut utiliser ce talent pour dépenser [triomphe] afin de déclencher jusqu’à trois attributs ou effets de sort différents au lieu d’un seul. Ces attributs ou effets de sort doivent pouvoir être déclenchés en dépensant [avantage] ou [triomphe].",
        en: "When your character casts a spell, they may use this talent to spend [triumph] to trigger up to three different qualities or spell effects instead of one. These qualities or spell effects must be ones that can be triggered by spending [advantage] or [triumph].",
      },
    },
    {
      id: "polymorph",
      tier: 4,
      activation: "passive",
      ranked: false,
      source: "expanded-players-guide",
      name: { fr: "Métamorphose", en: "Polymorph" },
      description: {
        fr: "Si le personnage possède au moins un rang dans la compétence Arcanes ou Divin, il peut lancer le sort de transformation. Toutefois, il ne peut utiliser ce sort que pour se transformer en créatures magiques ou surnaturelles (comme des dragons, des anges, des démons ou des élémentaires).",
        en: "If your character has at least one rank in the Arcana or Divine skill, they can cast the transform spell. However, they can use the spell to only transform into magical or supernatural creatures (such as dragons, angels, demons, or elementals).",
      },
    },
    {
      id: "strength-of-faith",
      tier: 4,
      activation: "active-maneuver",
      ranked: false,
      source: "expanded-players-guide",
      name: { fr: "Force de la foi", en: "Strength of Faith" },
      description: {
        fr: "Une fois par session, le personnage peut utiliser ce talent pour ajouter [succès] égaux à ses rangs en Sang-froid et [avantage] égaux à ses rangs en Volonté aux résultats du prochain test de Divin qu’il effectue pendant ce tour.",
        en: "Once per session, your character may use this talent to add [success] equal to their ranks in Discipline and [advantage] equal to their ranks in Willpower to the results of the next Divine skill check they make during this turn.",
      },
    },
    {
      id: "teleportation",
      tier: 4,
      activation: "active-action",
      ranked: false,
      source: "expanded-players-guide",
      name: { fr: "Téléportation", en: "Teleportation" },
      description: {
        fr: "Si le personnage possède au moins un rang en Arcanes, il peut utiliser ce talent une fois par session pour effectuer un test d’Arcanes Intimidant ([difficulté] [difficulté] [difficulté] [difficulté]). En cas de succès, il disparaît instantanément et réapparaît dans n’importe quel autre lieu du monde qu’il connaît déjà.\n\nLe personnage peut emmener jusqu’à cinq alliés avec lui quand il se téléporte, mais il doit ajouter [infortune] au test pour chaque allié. Il peut également se téléporter vers d’autres mondes ou plans d’existence ; toutefois, il doit alors augmenter une fois la difficulté du test (ou davantage, à la discrétion du MJ). Chaque fois que le personnage utilise ce talent, le MJ peut dépenser [menace] pour que la téléportation rate sa destination d’un niveau de portée par [menace] dépensée, ou dépenser [menace] [menace] [menace] [menace] ou [désespoir] pour que la téléportation tourne à la catastrophe (par exemple en faisant se matérialiser un personnage dans un mur, dans une autre personne ou en plein ciel, avec les terribles conséquences que le MJ jugera appropriées).",
        en: "If your character has at least one rank in Arcana, once per session, your character may use this talent to make a Daunting ([difficulty] [difficulty] [difficulty] [difficulty]) Arcana check. If they succeed, they instantly vanish and reappear in any other location in the world they already know about.\n\nYour character may bring up to five allies with them when they teleport, but they must add [setback] to the check for each ally. They may also teleport to different worlds or planes of existence; however, they must upgrade the difficulty of the check once (or more, at your GM’s discretion) if they do so. Whenever your character uses this talent, your GM may spend [threat] to have the teleportation miss the location by a range band per [threat] spent, or may spend [threat] [threat] [threat] [threat] or [despair] to have the teleportation go catastrophically wrong (by having a character materialize in a wall, another person, or midair, for instance, with the awful consequences to be determined by your GM).",
      },
    },
    {
      id: "dire-animal-companion",
      tier: 5,
      activation: "passive",
      ranked: false,
      source: "expanded-players-guide",
      name: { fr: "Compagnon animal redoutable", en: "Dire Animal Companion" },
      description: {
        fr: "Le personnage doit avoir acquis le talent Compagnon animal pour bénéficier de celui-ci. Si le personnage possède au moins un rang dans la compétence Origines, le compagnon animal avec lequel il a noué un lien grâce au talent Compagnon animal gagne un point de Vigueur (jusqu’à un maximum de 5) et quatre points de seuil de blessure. S’il s’agit d’une némésis, il augmente son seuil de stress de quatre. S’il s’agit d’un sbire ou d’un rival, il devient une némésis et obtient un seuil de stress de 6. S’il est de gabarit 0, il passe au gabarit 1. Le personnage choisit également d’augmenter soit son Agilité, soit sa Volonté de un (jusqu’à un maximum de 5), ainsi que son Pugilat, son Sang-froid, sa Perception ou sa Survie de un (jusqu’à un maximum de 5).",
        en: "Your character must have purchased the Animal Companion talent to benefit from this talent. If your character has at least one rank in the Primal skill, the animal companion they have bonded with through the Animal Companion talent increases its Brawn by one, to a maximum of 5, and its wound threshold by four. If it is a nemesis, it increases its strain threshold by four. If it is a minion or rival, it becomes a nemesis and gains a strain threshold of 6. If it is silhouette 0, it becomes silhouette 1. Your character also chooses to increase either its Agility or its Willpower by one, to a maximum of 5, and its Brawl, Discipline, Perception, or Survival by one, to a maximum of 5.",
      },
    },
    {
      id: "teleportation-improved",
      tier: 5,
      activation: "active-action",
      ranked: true,
      source: "expanded-players-guide",
      name: { fr: "Téléportation (Améliorée)", en: "Teleportation (Improved)" },
      description: {
        fr: "Le personnage doit avoir acquis le talent Téléportation pour bénéficier de celui-ci. Le personnage peut utiliser ce talent pour effectuer un test d’Arcanes Difficile ([difficulté] [difficulté] [difficulté]) afin de créer une balise, un glyphe ou un cercle de téléportation permanent à un endroit donné (son apparence est laissée à votre appréciation et à celle du MJ, mais il doit être grand et bien visible).\n\nQuand le personnage utilise le talent Téléportation, s’il choisit de se téléporter vers l’emplacement de sa balise, de son glyphe ou de son cercle de téléportation, la difficulté du test est Moyenne ([difficulté] [difficulté]) et il n’ajoute pas [infortune] pour téléporter des alliés supplémentaires. Il n’augmente pas non plus la difficulté du test pour se téléporter vers un autre monde ou plan d’existence.\n\nLe personnage peut avoir deux glyphes, balises ou cercles établis en même temps par rang de Téléportation (Améliorée). S’il en crée au-delà de cette limite, l’un des plus anciens, au choix du personnage, est détruit.",
        en: "Your character must have purchased the Teleportation talent to benefit from this talent. Your character may use this talent to make a Hard ([difficulty] [difficulty] [difficulty]) Arcana check to create a permanent beacon, glyph, or teleportation circle in a location (how it appears is up to you and your GM, but it should be large and noticeable).\n\nWhen your character uses the Teleportation talent, if they choose to teleport to the location of their beacon, glyph, or teleportation circle, the difficulty of the check is Average ([difficulty] [difficulty]) and they do not add [setback] for teleporting additional allies. They also do not upgrade the difficulty of the check to teleport to a different world or plane of existence.\n\nYour character can have two glyphs, beacons, or circles established at any one time per rank of Improved Teleportation. If they create any over this limit, one of the originals of your character’s choice is destroyed.",
      },
    },
  ];
