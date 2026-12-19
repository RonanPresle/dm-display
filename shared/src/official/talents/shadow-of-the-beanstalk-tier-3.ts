import type { OfficialTalent } from "../types.ts";

/** Shadow of the Beanstalk tier 3 talents (PDF pp. 50-52 of the English edition). */
export const SHADOW_OF_THE_BEANSTALK_TIER_3_TALENTS: readonly OfficialTalent[] =
  [
    {
      id: "applied-research",
      tier: 3,
      activation: "active-incidental",
      ranked: true,
      source: "shadow-of-the-beanstalk",
      name: { fr: "Recherche appliquée", en: "Applied Research" },
      description: {
        fr: "Le personnage peut utiliser ce talent avant d’effectuer un test pour utiliser n’importe quelle compétence de connaissance et l’Intelligence à la place de la compétence et de la caractéristique que le test exigerait normalement. Il peut utiliser ce talent un nombre de fois par session égal à ses rangs dans Recherche appliquée.\n\nQuand le personnage utilise ce talent, le joueur doit expliquer comment sa maîtrise du savoir lui permet d’accomplir cette tâche. De plus, le MJ peut décider qu’une compétence de connaissance particulière est la plus logique dans une situation donnée, et exiger que le personnage utilise cette compétence précise.",
        en: "Your character may use this talent before making a check to use any knowledge skill and Intellect instead of the skill and characteristic the check would normally require. Your character may use this talent a number of times per session equal to their ranks in Applied Research.\n\nWhen your character uses this talent, you should explain how their mastery of knowledge lets them accomplish this task. In addition, your GM may rule that a particular knowledge skill makes the most sense in a given situation, and require your character to use that specific knowledge skill.",
      },
    },
    {
      id: "bad-habit",
      tier: 3,
      activation: "active-maneuver",
      ranked: false,
      source: "shadow-of-the-beanstalk",
      name: { fr: "Mauvaise habitude", en: "Bad Habit" },
      description: {
        fr: "Le personnage peut utiliser ce talent pour devenir désorienté jusqu’à la fin de la rencontre. Au début de chacun de ses tours, s’il est toujours désorienté à cause de ce talent, il récupère 2 points de stress.",
        en: "Your character may use this talent to become disoriented for the remainder of the encounter. At the beginning of each of your character’s turns, if they are still disoriented due to this talent, they heal 2 strain.",
      },
    },
    {
      id: "body-guard",
      tier: 3,
      activation: "active-maneuver",
      ranked: true,
      source: "shadow-of-the-beanstalk",
      name: { fr: "Garde du corps", en: "Body Guard" },
      description: {
        fr: "Une fois par round, le personnage peut subir un nombre de points de stress ne dépassant pas ses rangs dans Garde du corps pour utiliser ce talent. Il choisit un allié engagé avec lui : jusqu’à la fin du prochain tour du personnage, il augmente la difficulté de tous les tests de combat ciblant cet allié d’un nombre de fois égal au stress subi.",
        en: "Once per round, your character may suffer a number of strain no greater than their ranks in Body Guard to use this talent. Choose one ally engaged with your character, until the end of your character's next turn, upgrade the difficulty of all combat checks targeting that ally a number of times equal to the strain suffered.",
      },
    },
    {
      id: "dumb-luck",
      tier: 3,
      activation: "active-incidental",
      ranked: false,
      source: "shadow-of-the-beanstalk",
      name: { fr: "Coup de chance", en: "Dumb Luck" },
      description: {
        fr: "Une fois par session, le joueur peut dépenser un Point Narratif pour utiliser ce talent après que son personnage a subi une blessure critique mais avant que le résultat ne soit tiré. Son adversaire doit tirer deux résultats, et le joueur choisit celui qui s’applique à son personnage.",
        en: "Once per session, you may spend a Story Point to use this talent after your character suffers a Critical Injury but before the result is rolled. Their opponent must roll two results, and you select which applies to your character.",
      },
    },
    {
      id: "hard-boiled",
      tier: 3,
      activation: "active-incidental",
      ranked: false,
      source: "shadow-of-the-beanstalk",
      name: { fr: "Dur à cuire", en: "Hard-Boiled" },
      description: {
        fr: "Quand le personnage effectue un test pour se remettre du stress à la fin d’une rencontre (comme décrit page 117 du Livre de base Genesys), il peut effectuer un test de Résistance Simple (–) au lieu d’un test de Sang-froid ou de Calme. S’il le fait, il récupère 1 point de stress par [succès] et 1 blessure par [avantage].",
        en: "When your character makes a check to recover from strain at the end of an encounter (as described on page 117 of the Genesys Core Rulebook), your character may make a Simple (–) Resilience check instead of Discipline or Cool. If your character does so, they heal 1 strain per [success] and 1 wound per [advantage].",
      },
    },
    {
      id: "hold-it-steady",
      tier: 3,
      activation: "active-incidental",
      ranked: false,
      source: "shadow-of-the-beanstalk",
      name: { fr: "Prise ferme", en: "Hold It Steady" },
      description: {
        fr: "Avant d’effectuer un test de combat avec une arme dotée de la qualité Rafale, le personnage peut utiliser ce talent pour utiliser la qualité Rafale sans augmenter la difficulté du test de combat. S’il le fait, chaque fois qu’il déclenche un coup supplémentaire pendant l’attaque, il subit 2 points de stress.",
        en: "Before performing a combat check using a weapon with the Auto-fire quality, your character may use this talent to use the Auto-fire quality without increasing the difficulty of the combat check. If they do so, each time they trigger an additional hit during the attack, they suffer 2 strain.",
      },
    },
    {
      id: "laugh-it-off",
      tier: 3,
      activation: "active-incidental-out-of-turn",
      ranked: false,
      source: "shadow-of-the-beanstalk",
      name: { fr: "Rire de tout", en: "Laugh It Off" },
      description: {
        fr: "Quand le personnage est ciblé par un test de compétence social, il peut utiliser ce talent pour dépenser [menace] [menace] [menace] ou [désespoir] afin de réduire le stress infligé par le test d’un montant égal à ses rangs en Charme. S’il le fait, le personnage qui l’a ciblé subit un montant de stress égal au stress réduit.",
        en: "When your character is targeted by a social skill check they may use this talent to spend [threat] [threat] [threat] or [despair] to reduce any strain the check inflicts by a number equal to their ranks in Charm. If they do so, the character who targeted them suffers an amount of strain equal to the amount of strain reduced.",
      },
    },
    {
      id: "martial-weapons-master",
      tier: 3,
      activation: "active-action",
      ranked: false,
      source: "shadow-of-the-beanstalk",
      name: { fr: "Maître des armes martiales", en: "Martial Weapons Master" },
      description: {
        fr: "Tant qu’il est armé d’une arme de corps à corps, le personnage peut utiliser ce talent pour effectuer un test de Corps à corps Moyen ([difficulté] [difficulté]). En cas de réussite, il peut forcer une cible engagée à lâcher une arme qu’elle tient ou à se déplacer d’une bande de portée au plus, dans la direction de son choix.\n\nSi le personnage force un rival ou une némésis nommé à entrer dans un terrain dangereux (ou à tomber d’un rebord ou d’une falaise) avec ce talent, le MJ peut dépenser un Point Narratif pour lui permettre de se rattraper au bord et de tomber à terre à la place.",
        en: "While armed with a Melee weapon, your character may use this talent to make an Average ([difficulty] [difficulty]) Melee check. If successful, your character may force one engaged target to either drop one weapon they are holding or move up to one range band in a direction of your choosing.\n\nIf your character forces a named rival or nemesis into dangerous terrain (or off a ledge or cliff) using this talent, your GM can spend a Story Point to allow them to catch themselves at the edge and fall prone instead.",
      },
    },
    {
      id: "net-warrior",
      tier: 3,
      activation: "active-action",
      ranked: false,
      source: "shadow-of-the-beanstalk",
      name: { fr: "Guerrier du Réseau", en: "Net Warrior" },
      description: {
        fr: "Tant qu’il accède à un système au moyen d’une interface cerveau-machine (ICM), le personnage peut utiliser ce talent pour effectuer un test opposé d’Informatique (Piratage) contre Informatique (Maintenance) ciblant un autre personnage présent sur le système dont il a connaissance. La cible subit 1 point de stress par [succès] et, si elle utilise une ICM, elle subit aussi 1 blessure par [succès].",
        en: "While accessing a system using a brain-machine interface (BMI), your character may use this talent to make an opposed Computers (Hacking) versus Computers (Sysops) check targeting one other character on the system that they are aware of. The target suffers 1 strain per [success], and if they are using a BMI, they also suffer 1 wound per [success].",
      },
    },
    {
      id: "nimble",
      tier: 3,
      activation: "active-incidental",
      ranked: false,
      source: "shadow-of-the-beanstalk",
      name: { fr: "Preste", en: "Nimble" },
      description: {
        fr: "Au début du tour du personnage, le joueur peut dépenser un Point Narratif pour utiliser ce talent et permettre à son personnage d’effectuer une manœuvre de déplacement en tant qu’incident. (Cela ne compte pas dans la limite de deux manœuvres par tour.) S’il utilise ce talent, le personnage ne peut effectuer qu’une seule manœuvre de déplacement supplémentaire pendant ce tour.",
        en: "At the start of your character’s turn, you may spend one Story Point to use this talent to allow your character to perform a move maneuver as an incidental. (This does not count against the limit of two maneuvers per turn.) If you use this talent, your character can only perform one additional move maneuver during this turn.",
      },
    },
    {
      id: "snare",
      tier: 3,
      activation: "active-action",
      ranked: false,
      source: "shadow-of-the-beanstalk",
      name: { fr: "Piège", en: "Snare" },
      description: {
        fr: "Une fois par session, le personnage peut utiliser ce talent pour effectuer un test d’Informatique (Maintenance) Difficile ([difficulté] [difficulté] [difficulté]). En cas de réussite, une fois avant la fin de la rencontre, le joueur peut dépenser un Point Narratif pour forcer un personnage de la rencontre à effectuer, en tant qu’incident, un test de Vigilance Intimidant ([difficulté] [difficulté] [difficulté] [difficulté]). En cas d’échec, il est sonné jusqu’à la fin de son prochain tour, plus un tour supplémentaire par [menace] [menace].",
        en: "Once per session, your character may use this talent to make a Hard ([difficulty] [difficulty] [difficulty]) Computers (Sysops) check. If they succeed, once before the end of the encounter, you may spend a Story Point to force one character in the encounter to make a Daunting ([difficulty] [difficulty] [difficulty] [difficulty]) Vigilance check as an incidental. If they fail, they are staggered until the end of their next turn, plus one additional turn per [threat] [threat].",
      },
    },
    {
      id: "suppressing-fire",
      tier: 3,
      activation: "active-maneuver",
      ranked: true,
      source: "shadow-of-the-beanstalk",
      name: { fr: "Tir de suppression", en: "Suppressing Fire" },
      description: {
        fr: "Si le personnage n’effectue pas de test de combat pendant son tour, il utilise ce talent pour cibler un personnage (ou un groupe de sbires) à portée longue. Ce personnage doit améliorer une fois la difficulté de tous les tests de combat à distance qu’il effectue jusqu’à la fin du prochain tour du personnage. Le personnage peut choisir d’affecter un personnage supplémentaire pour chaque rang supplémentaire de Tir de suppression.\n\nLe personnage doit tenir une arme à distance pour utiliser ce talent. Le MJ peut aussi décider que le personnage ne peut pas utiliser ce talent s’il n’a pas de ligne de tir ou de portée sur la cible.",
        en: "If your character does not make a combat check during their turn, they use this talent to target one character (or minion group) within long range. That character must upgrade the difficulty of any ranged combat checks they make once until the end of your character’s next turn. Your character may choose to affect one additional character for each additional rank of Suppressing Fire.\n\nYour character must be holding a ranged weapon to use this talent. Your GM can also rule that your character can’t use this talent if they have no line of fire or range to the target.",
      },
    },
    {
      id: "takedown",
      tier: 3,
      activation: "active-action",
      ranked: false,
      source: "shadow-of-the-beanstalk",
      name: { fr: "Plaquage", en: "Takedown" },
      description: {
        fr: "Le personnage peut utiliser ce talent pour effectuer un test opposé de Pugilat contre Résistance ciblant un adversaire engagé. Si le test réussit, la cible est mise à terre et immobilisée jusqu’à la fin du prochain tour du personnage. Si la cible est un sbire ou un rival, le personnage peut dépenser [triomphe] pour la neutraliser (sans la tuer) à la place.",
        en: "Your character may use this talent to make an opposed Brawl versus Resilience check targeting one engaged opponent. If the check succeeds, the target is knocked prone and is immobilized until the end of your character’s next turn. If the target is a minion or rival, your character can spend [triumph] to incapacitate (but not kill) the target instead.",
      },
    },
    {
      id: "undercity-contacts-improved",
      tier: 3,
      activation: "active-incidental",
      ranked: false,
      source: "shadow-of-the-beanstalk",
      name: {
        fr: "Contacts des bas-fonds (amélioré)",
        en: "Undercity Contacts (Improved)",
      },
      description: {
        fr: "Le personnage doit avoir acheté le talent Contacts des bas-fonds pour bénéficier de celui-ci. Quand le joueur utilise Contacts des bas-fonds, il peut choisir de dépenser deux Points Narratifs au lieu d’un. S’il le fait, son personnage apprend l’emplacement précis de la cible.",
        en: "Your character must have purchased the Undercity Contacts talent to benefit from this talent. When you use Undercity Contacts, you may choose to spend two Story Points instead of one. If you do, your character learns the target's specific location.",
      },
    },
    {
      id: "you-owe-me-one",
      tier: 3,
      activation: "active-incidental",
      ranked: false,
      source: "shadow-of-the-beanstalk",
      name: { fr: "Tu m’en dois une", en: "You Owe Me One" },
      description: {
        fr: "Une fois par session, le joueur peut dépenser deux Points Narratifs pour utiliser ce talent et faire en sorte qu’un PNJ de la rencontre en cours doive une faveur à son personnage. Si la faveur n’est pas réglée à la fin de la rencontre, elle est oubliée.\n\nC’est au joueur et au MJ de déterminer exactement pourquoi le PNJ doit une faveur au personnage.",
        en: "Once per session, you may spend two Story Points to use this talent to have one NPC in the current encounter owe your character a favor. If the favor is not resolved by the end of the encounter, it is forgotten.\n\nIt’s up to you and your GM to determine exactly why the NPC owes your character a favor.",
      },
    },
  ];
