import type { OfficialTalent } from "../types.ts";

/** Core Rulebook tier 4 talents (pp. 80-82 of the English edition). */
export const CORE_TIER_4_TALENTS: readonly OfficialTalent[] = [
  {
    id: "cant-we-talk-about-this",
    tier: 4,
    activation: "active-action",
    ranked: false,
    source: "core",
    name: { fr: "On peut en parler ?", en: "Can’t We Talk About This?" },
    description: {
      fr: "Le personnage peut utiliser ce talent pour faire un test opposé de Charme ou de Tromperie contre Sang-froid qui cible un adversaire unique (hors Némésis) à portée moyenne. En cas de succès, jusqu’à la fin de son prochain tour, la cible ne peut pas attaquer le personnage ni tenter d’action hostile. Le personnage peut dépenser [avantage] [avantage] pour augmenter la durée de l’effet d’un tour supplémentaire, et [triomphe] pour étendre cet avantage à tous ses alliés identifiés à portée courte.\n\nL’effet s’arrête immédiatement si le personnage ou un allié connu attaque la cible. De plus, le MJ peut décider que certaines cibles sont immunisées. Par exemple, une tourelle automatique n’aurait aucun intérêt à résoudre le conflit par la discussion, pas plus que quelqu’un qui serait plein de rancœur à l’encontre du personnage, ou qui aurait une bonne raison de vouloir se venger.\n\nCe talent convient à tous les univers.",
      en: "Your character can use this talent to make an opposed Charm or Deception versus Discipline check targeting a single non-nemesis adversary within medium range. If the check succeeds, the target cannot attack your character (or perform hostile actions against your character) until the end of their next turn. You may spend [advantage] [advantage] to increase the length of the effect by one additional turn, and spend [triumph] to extend the benefits to all of their identified allies within short range.\n\nThe effect ends immediately if your character or a known ally attacks the target. In addition, your GM may rule that some targets are immune to this ability. An automated sentry turret, for example, has no interest in resolving a conflict through talking, nor would someone consumed by rage and the desire for revenge against your character.\n\nYou should use this talent in all settings.",
    },
  },
  {
    id: "deadeye",
    tier: 4,
    activation: "active-incidental",
    ranked: false,
    source: "core",
    name: { fr: "Dans le mille", en: "Deadeye" },
    description: {
      fr: "Après que le personnage a infligé une blessure critique avec une arme à Distance et qu’il a lancé les dés pour en déterminer le résultat, il peut subir 2 points de stress pour utiliser ce talent. Ensuite, le joueur peut sélectionner n’importe quelle blessure critique de même sévérité à appliquer à la cible à la place.\n\nCe talent convient à tous les univers.",
      en: "After your character inflicts a Critical Injury with a ranged weapon and rolls the result, your character may suffer 2 strain to use this talent. Then, you may select any Critical Injury of the same severity to apply to the target instead.\n\nYou should use this talent in all settings.",
    },
  },
  {
    id: "defensive",
    tier: 4,
    activation: "passive",
    ranked: true,
    source: "core",
    name: { fr: "Défensif", en: "Defensive" },
    description: {
      fr: "Chaque rang de Défensif augmente de un la défense au Corps à corps et à Distance du personnage.\n\nCe talent convient à tous les univers.",
      en: "Each rank of Defensive increases your character’s melee defense and ranged defense by one.\n\nYou should use this talent in all settings.",
    },
  },
  {
    id: "defensive-driving",
    tier: 4,
    activation: "passive",
    ranked: true,
    source: "core",
    name: { fr: "Conduite stratégique", en: "Defensive Driving" },
    description: {
      fr: "Augmente la défense de n'importe quel véhicule piloté par votre personnage de 1 par rang de Conduite Stratégique. Ce talent nécessite l’emploi des règles optionnelles sur la conduite d’un véhicule, page 220. Si ces règles ne sont pas utilisées dans l’univers où vous jouez, ce talent ajoute un dé d’infortune [infortune] par rang aux tests de combat qui ciblent soit le véhicule de votre personnage, soit votre personnage lui-même tant qu’il est au volant.\n\nCe talent doit être utilisé dans les univers steampunk, guerre uchronique, monde contemporain, science-fiction et space opera.",
      en: "Increase the defense of any vehicle your character pilots by one per rank of Defensive Driving.\n\nThe specifics of this talent require the optional vehicle rules, on page 220. If your game does not use these rules, this talent adds [setback] per rank to combat checks targeting your character’s vehicle or your character while piloting it.\n\nYou should use this talent in the steampunk, weird war, modern day, science fiction, and space opera settings.",
    },
  },
  {
    id: "enduring",
    tier: 4,
    activation: "passive",
    ranked: true,
    source: "core",
    name: { fr: "Endurance", en: "Enduring" },
    description: {
      fr: "Chaque rang augmente de un la valeur d’encaissement du personnage.\n\nCe talent convient à tous les univers.",
      en: "Each rank of Enduring increases your character’s soak value by one.\n\nYou should use this talent in all settings.",
    },
  },
  {
    id: "field-commander-improved",
    tier: 4,
    activation: "passive",
    ranked: false,
    source: "core",
    name: {
      fr: "Officier supérieur (amélioré)",
      en: "Field Commander (Improved)",
    },
    description: {
      fr: "Le personnage doit avoir acheté le talent Officier supérieur au préalable. Quand le personnage utilise le talent Officier supérieur, il affecte un nombre d’alliés égal à deux fois sa Présence. De plus, le personnage peut dépenser [triomphe] pour permettre à l’un de ses alliés de subir 1 point de stress pour effectuer une action à la place d’une manœuvre.\n\nCe talent convient à tous les univers.",
      en: "Your character must have purchased the Field Commander talent to benefit from this talent. When your character uses the Field Commander talent, your character affects a number of allies equal to twice the character’s Presence. In addition, you may spend [triumph] to allow one ally to suffer 1 strain to perform an action, instead of a maneuver.\n\nYou should use this talent in all settings.",
    },
  },
  {
    id: "how-convenient",
    tier: 4,
    activation: "active-action",
    ranked: false,
    source: "core",
    name: { fr: "Comme par hasard !", en: "How Convenient!" },
    description: {
      fr: "Une fois par session, le personnage peut utiliser ce talent pour effectuer un test de Mécanique Difficile ([difficulté] [difficulté] [difficulté]). En cas de succès, l’un des appareils impliqués dans la rencontre en cours (avec l’accord du MJ) tombe en panne. Cela peut être en raison des actions du personnage ou le fruit d’un hasard providentiel !\n\nCe talent convient à tous les univers.",
      en: "Once per session, your character may use this talent to make a Hard ([difficulty] [difficulty] [difficulty]) Mechanics check. If successful, one device involved in the current encounter (subject to your GM’s approval) spontaneously fails. This can be because of your character’s actions, or it can simply be incredibly convenient timing!\n\nYou should use this talent in all settings.",
    },
  },
  {
    id: "inspiring-rhetoric-supreme",
    tier: 4,
    activation: "active-incidental",
    ranked: false,
    source: "core",
    name: {
      fr: "Sens de la rhétorique (ultime)",
      en: "Inspiring Rhetoric (Supreme)",
    },
    description: {
      fr: "Le personnage doit avoir acheté le talent Sens de la rhétorique au préalable. Le personnage peut choisir de subir 1 point de stress pour utiliser le talent Sens de la rhétorique au prix d’une manœuvre à la place d’une action.\n\nCe talent convient à tous les univers.",
      en: "Your character must have purchased the Inspiring Rhetoric talent to benefit from this talent. Your character may choose to suffer 1 strain to use the Inspiring Rhetoric talent as a maneuver, instead of as an action.\n\nYou should use this talent in all settings.",
    },
  },
  {
    id: "mad-inventor",
    tier: 4,
    activation: "active-action",
    ranked: false,
    source: "core",
    name: { fr: "Inventeur de génie", en: "Mad Inventor" },
    description: {
      fr: "Une fois par session, le personnage peut utiliser ce talent pour effectuer un test de Mécanique et tenter de bricoler l’équivalent fonctionnel de n’importe quel objet à l’aide de pièces récupérées. La difficulté du test dépend de la rareté de l’objet, voir le Tableau I.4-1 : Rareté des objets de l’inventeur de génie.\n\nLe MJ peut modifier le test selon les circonstances ou décréter que certains objets ne peuvent être créés avec les pièces disponibles sur place (si le personnage est en prison, par exemple). Le MJ peut dépenser [désespoir] obtenu au test pour expliquer que l’objet met en danger celui qui le manipule et son entourage. Par exemple, un pistolet peut exploser au lieu d’être à court de munitions, un masque à gaz peut provoquer des étourdissements chez celui qui le porte.\n\nCe talent doit être utilisé dans les univers steampunk et guerre uchronique.\n\nTableau I.4-1 : Rareté des objets de l’inventeur de génie\nRareté 0-2 : Facile ([difficulté])\nRareté 3-4 : Moyenne ([difficulté] [difficulté])\nRareté 5-6 : Difficile ([difficulté] [difficulté] [difficulté])\nRareté 7 : Intimidante ([difficulté] [difficulté] [difficulté] [difficulté])\nRareté 8 : Exceptionnelle ([difficulté] [difficulté] [difficulté] [difficulté] [difficulté])\nRareté 9+ : Impossible (voir page 18)",
      en: "Once per session, your character may use this talent to make a Mechanics check to attempt to cobble together the functional equivalent of any item using spare parts or salvage. The difficulty of the check is based on the item’s rarity; see Table I.4–1: Mad Inventor Item Rarity.\n\nYour GM will modify the check based on the circumstances and might decide that some items simply can’t be created with what’s available (if you are being held in a prison cell, for instance). Your GM may spend [despair] on the check to indicate the item ends up being dangerous to the user and anyone around them in some way. For instance, a pistol might explode instead of running out of ammo, or a breathing mask might make the user light-headed.\n\nYou should use this talent in the steampunk and weird war settings.\n\nTable I.4–1: Mad Inventor Item Rarity\nRarity 0–2: Easy ([difficulty])\nRarity 3–4: Average ([difficulty] [difficulty])\nRarity 5–6: Hard ([difficulty] [difficulty] [difficulty])\nRarity 7: Daunting ([difficulty] [difficulty] [difficulty] [difficulty])\nRarity 8: Formidable ([difficulty] [difficulty] [difficulty] [difficulty] [difficulty])\nRarity 9+: Impossible (see page 18)",
    },
  },
  {
    id: "overcharge",
    tier: 4,
    activation: "active-action",
    ranked: false,
    source: "core",
    name: { fr: "Surcharge", en: "Overcharge" },
    description: {
      fr: "Une fois par rencontre, le personnage peut utiliser ce talent pour effectuer un test de Mécanique Difficile ([difficulté] [difficulté] [difficulté]) et choisir l’un de ses implants cybernétiques qui lui donne au choix : +1 à une valeur de caractéristique, +1 rang dans une compétence, +1 rang dans un talent qui le permet. En cas de succès, jusqu’à la fin de la rencontre, l’implant choisi donne +2 à la valeur de la caractéristique affectée à la place (avec un maximum de 7), au rang de la compétence (avec un maximum de 5) ou au rang de talent.\n\nLe MJ peut dépenser [désespoir] ou [menace] [menace] [menace] obtenus lors du test pour provoquer un court-circuit qui se produit à la fin de la rencontre. L’implant cybernétique ne sera alors plus d’aucune utilité tant que le personnage n’aura pas consacré plusieurs heures et un test de Mécanique Moyen ([difficulté] [difficulté]) à le réparer.\n\nCe talent doit être utilisé dans les univers de science-fiction et space opera.",
      en: "Once per encounter, your character may use this talent to make a Hard ([difficulty] [difficulty] [difficulty]) Mechanics check and choose one of their cybernetic implants that grants them one of the following: +1 to a characteristic rating, +1 rank to a skill, +1 rank of a ranked talent. If your character succeeds, until the end of the encounter, the chosen cybernetic instead provides +2 to the affected characteristic rating (to a maximum of 7), skill (to a maximum of 5), or ranked talent.\n\nYour GM may spend [despair] or [threat] [threat] [threat] from the check to have the overcharged cybernetic short out at the end of the encounter; it provides no benefit until your character spends several hours making an Average ([difficulty] [difficulty]) Mechanics check to repair it.\n\nYou should use this talent in the science fiction and space opera settings.",
    },
  },
  {
    id: "scathing-tirade-supreme",
    tier: 4,
    activation: "active-incidental",
    ranked: false,
    source: "core",
    name: {
      fr: "Répartie caustique (ultime)",
      en: "Scathing Tirade (Supreme)",
    },
    description: {
      fr: "Le personnage doit avoir acheté le talent Répartie caustique au préalable. Le personnage peut choisir de subir 1 point de stress pour utiliser le talent Répartie caustique au prix d’une manœuvre à la place d’une action.\n\nCe talent convient à tous les univers.",
      en: "Your character must have purchased the Scathing Tirade talent to benefit from this talent. Your character may choose to suffer 1 strain to use the Scathing Tirade talent as a maneuver, instead of as an action.\n\nYou should use this talent in all settings.",
    },
  },
];
