import type { OfficialTalent } from "../types.ts";

/** Shadow of the Beanstalk tier 4 and 5 talents (PDF pp. 52-53 of the English edition). */
export const SHADOW_OF_THE_BEANSTALK_TIER_4_5_TALENTS: readonly OfficialTalent[] =
  [
    {
      id: "burn-through",
      tier: 4,
      activation: "active-incidental",
      ranked: false,
      source: "shadow-of-the-beanstalk",
      name: { fr: "Percée", en: "Burn Through" },
      description: {
        fr: "Après avoir réussi une action de briser la glace, le personnage peut subir 3 points de stress pour utiliser ce talent. S’il le fait, il peut effectuer une seconde action de neutraliser la glace sur le même système en tant qu’incident.",
        en: "After making a successful break ice action, your character may suffer 3 strain to use this talent. If they do, they may perform a second override ice action on the same system as an incidental.",
      },
    },
    {
      id: "elementary",
      tier: 4,
      activation: "active-action",
      ranked: false,
      source: "shadow-of-the-beanstalk",
      name: { fr: "Élémentaire", en: "Elementary" },
      description: {
        fr: "Une fois par session, le personnage peut utiliser ce talent pour effectuer un test de Perception Difficile ([difficulté] [difficulté] [difficulté]) sur une scène de crime. En cas de réussite, il identifie toutes les caractéristiques physiques marquantes d’une personne présente sur la scène du crime au moment où celui-ci a été commis (tant que le crime date de moins de 48 heures). Cela peut inclure sa taille, son poids, sa morphologie, ses vêtements et le fait qu’elle soit humaine ou non. Le personnage peut identifier toutes les caractéristiques physiques d’une personne supplémentaire présente sur la scène du crime par [succès] supplémentaire.",
        en: "Once per session, your character may use this talent to make a Hard ([difficulty] [difficulty] [difficulty]) Perception check while present at a crime scene. If they succeed, they identify all prominent physical characteristics of one person who was at the crime scene when the crime was committed (as long as the crime was committed in the past 48 hours). This could include a person's height, weight, body type, clothing, and if they are human or not. Your character may identify all the physical characteristics of one additional person present at the crime scene per additional [success].",
      },
    },
    {
      id: "offensive-driving",
      tier: 4,
      activation: "active-action",
      ranked: false,
      source: "shadow-of-the-beanstalk",
      name: { fr: "Conduite offensive", en: "Offensive Driving" },
      description: {
        fr: "Tant qu’il conduit ou pilote un véhicule, le personnage peut utiliser ce talent pour choisir un autre véhicule à portée moyenne et effectuer un test opposé de Conduite ou de Pilotage contre Conduite ou Pilotage (selon que le personnage et le pilote adverse utilisent Conduite ou Pilotage pour diriger leur véhicule) ciblant le conducteur ou le pilote de l’autre véhicule. En cas de réussite, le joueur tire deux fois sur le Tableau III.2-19 : Résultats des dégâts critiques, page 230 du Livre de base Genesys. Il choisit un résultat de dégâts critiques à appliquer au véhicule du personnage et l’autre à appliquer à l’autre véhicule. Il peut dépenser [triomphe] pour ajouter +20 à un résultat de dégâts critiques. Le MJ peut dépenser [désespoir] pour ajouter +20 aux deux résultats de dégâts critiques.",
        en: "While driving or piloting a vehicle, your character may use this talent to select one other vehicle within medium range and make an opposed Driving or Piloting versus Driving or Piloting check (depending on whether your character and their opponent pilot are using Driving or Piloting to control their vehicle) targeting the other vehicle’s driver or pilot. If successful, roll twice on Table III.2–19: Critical Hit Result, on page 230 of the Genesys Core Rulebook. Choose one Critical Hit result to apply to your character’s vehicle, and the other to apply to the other vehicle. You may spend [triumph] to add +20 to one Critical Hit result. Your GM may spend [despair] to add +20 to both Critical Hit results.",
      },
    },
    {
      id: "parkour-improved",
      tier: 4,
      activation: "active-incidental",
      ranked: false,
      source: "shadow-of-the-beanstalk",
      name: { fr: "Parkour ! (amélioré)", en: "Parkour! (Improved)" },
      description: {
        fr: "Le personnage doit avoir acheté le talent Parkour ! pour bénéficier de celui-ci. Une fois par round, quand il utilise le talent Parkour !, le personnage peut subir 4 points de stress au lieu de 1 pour se déplacer vers n’importe quel endroit à portée moyenne au lieu de portée courte. Toutes les autres restrictions de Parkour ! s’appliquent à ce déplacement.",
        en: "Your character must have purchased the Parkour! talent to benefit from this talent. Once per round, when using the Parkour! talent, your character may suffer 4 strain instead of 1 strain to move to any location within medium range instead of within short range. All other restrictions of Parkour! apply to this movement.",
      },
    },
    {
      id: "quick-witted",
      tier: 4,
      activation: "active-incidental-out-of-turn",
      ranked: false,
      source: "shadow-of-the-beanstalk",
      name: { fr: "Vif d’esprit", en: "Quick-Witted" },
      description: {
        fr: "Une fois par rencontre, après qu’un autre personnage a effectué un test de compétence sociale, le personnage peut utiliser ce talent pour effectuer un test de Vigilance Moyen ([difficulté] [difficulté]). En cas de réussite, le joueur peut ajouter au test de l’autre personnage un nombre de [succès] ou d’[avantage] (au choix) égal aux rangs de son personnage en Charme. En cas d’échec, le personnage subit 3 points de stress.",
        en: "Once per encounter, after another character makes a social skill check, your character may use this talent to make an Average ([difficulty] [difficulty]) Vigilance check. If successful, you may add a number of [success] or [advantage] (your choice) equal to your character’s ranks in Charm to the other character’s check. If your character fails, your character suffers 3 strain.",
      },
    },
    {
      id: "urban-combatant",
      tier: 4,
      activation: "active-incidental-out-of-turn",
      ranked: false,
      source: "shadow-of-the-beanstalk",
      name: { fr: "Combattant urbain", en: "Urban Combatant" },
      description: {
        fr: "Quand le personnage est ciblé par un test de combat dans un environnement urbain, le joueur peut dépenser un Point Narratif pour utiliser ce talent avant que la réserve de dés ne soit lancée. S’il le fait, l’adversaire du personnage retire tous les [fortune] ajoutés au test et ajoute à la place un nombre égal d’[échec] aux résultats.",
        en: "When your character is targeted by a combat check while in an urban environment, you may spend one Story Point to use this talent before the dice pool is rolled. If you do so, your character's opponent removes all [boost] added to the check, and instead adds an equal number of [failure] to the results.",
      },
    },
    {
      id: "you-owe-me-one-improved",
      tier: 4,
      activation: "active-incidental",
      ranked: false,
      source: "shadow-of-the-beanstalk",
      name: {
        fr: "Tu m’en dois une (amélioré)",
        en: "You Owe Me One (Improved)",
      },
      description: {
        fr: "Le personnage doit avoir acheté le talent Tu m’en dois une pour bénéficier de celui-ci. Une fois par session, le joueur peut dépenser deux Points Narratifs pour utiliser Tu m’en dois une et faire en sorte qu’un PNJ de la rencontre en cours doive une grosse faveur à son personnage au lieu d’une faveur. Si la grosse faveur n’est pas réglée à la fin de la rencontre, elle est oubliée.",
        en: "Your character must have purchased the You Owe Me One talent to benefit from this talent. Once per session, you may spend two Story Points to use You Owe Me One to have one NPC in the current encounter owe your character a big favor instead of a favor. If the big favor is not resolved by the end of the encounter, it is forgotten.",
      },
    },
    {
      id: "drone-master",
      tier: 5,
      activation: "passive",
      ranked: false,
      source: "shadow-of-the-beanstalk",
      name: { fr: "Maître des drones", en: "Drone Master" },
      description: {
        fr: "Le personnage peut contrôler deux drones ou groupes de sbires de drones d’une taille ne dépassant pas sa Volonté (soit selon les règles de la page 233, soit via le talent Compagnon animal, page 77 du Livre de base Genesys). Le personnage résout le tour de chaque drone (ou groupe de sbires) individuellement, en choisissant l’ordre dans lequel ils s’activent.",
        en: "Your character may control two drones or minion groups of drones no larger than your character's Willpower (either via the rules found on page 233 or via the Animal Companion talent, found on page 77 of the Genesys Core Rulebook). Your character resolves each drone’s (or minion group's) turn individually, choosing the order in which they activate.",
      },
    },
    {
      id: "ghost-in-the-machine",
      tier: 5,
      activation: "active-action",
      ranked: false,
      source: "shadow-of-the-beanstalk",
      name: { fr: "Fantôme dans la machine", en: "Ghost in the Machine" },
      description: {
        fr: "Tant qu’il dispose d’un point d’accès au Réseau, le personnage peut utiliser ce talent pour effectuer un test d’Informatique (Piratage) Difficile ([difficulté] [difficulté] [difficulté]). En cas de réussite, il peut choisir un drone, un véhicule ou un équipement impliqué dans la rencontre en cours et dicter ses actions jusqu’au début du prochain tour du personnage.\n\nIl peut aussi choisir quelqu’un doté d’implants cybernétiques ou portant une armure assistée ou un exosquelette, et le manipuler jusqu’au début du prochain tour du personnage. Le MJ doit donner son accord, mais cela pourrait inclure l’extinction de cyberyeux, le contrôle des mouvements de cybermembres ou l’éjection de l’occupant d’un exosquelette.\n\nLe personnage peut dépenser [avantage] [avantage] [avantage] sur le test pour prolonger les effets d’un round supplémentaire, ou dépenser [triomphe] pour les prolonger jusqu’à la fin de la rencontre.",
        en: "As long as they have some sort of access point to the Network, your character may use this talent to make a Hard ([difficulty] [difficulty] [difficulty]) Computers (Hacking) check. If they succeed, they may select one drone, vehicle, or piece of equipment involved in the current encounter and dictate its actions until the start of your character’s next turn.\n\nAlternatively, your character can select someone with cybernetic implants or who is wearing powered armor or an exosuit and manipulate it until the beginning of your character’s next turn. This must be approved by your GM but could include shutting off cybereyes, directing the movements of cyberlimbs, or causing an exosuit to eject its occupant.\n\nYour character may spend [advantage] [advantage] [advantage] on the check to extend the effects for one additional round, or they may spend [triumph] to extend the effects for the remainder of the encounter.",
      },
    },
    {
      id: "master-plan",
      tier: 5,
      activation: "active-action",
      ranked: false,
      source: "shadow-of-the-beanstalk",
      name: { fr: "Plan magistral", en: "Master Plan" },
      description: {
        fr: "Une fois par session, le personnage peut utiliser ce talent pour effectuer un test de Sang-froid Difficile ([difficulté] [difficulté] [difficulté]). En cas de réussite, il révèle que les circonstances terribles dans lesquelles il se trouve font toutes partie d’un plan brillant qu’il avait établi plus tôt. Il choisit alors un adversaire de la rencontre qui n’est pas une némésis et révèle qu’il s’agit d’un proche ami ou allié qui s’est positionné pour aider le personnage précisément à cet instant.\n\nLes détails de l’identité de l’allié dépendent du type de rencontre et de l’accord du MJ. Cependant, l’allié a aussi pu faire son travail à l’avance, par exemple en chargeant un escadron de drones de munitions à blanc, en coupant l’alimentation d’un système de sécurité ou en plaçant un traceur sur le véhicule d’un adversaire.",
        en: "Once per session, your character may use this talent to make a Hard ([difficulty] [difficulty] [difficulty]) Discipline check. If they succeed, they reveal that whatever terrible circumstances they currently find themselves in are all part of a brilliant plan that they established at an earlier point. They then choose one non-nemesis adversary in the encounter and reveal them to be a close friend or ally who has positioned themselves to help your character at this exact moment.\n\nThe details of which character turns out to be an ally depend on the type of encounter and your GM’s approval. However, the ally could also have done their work beforehand, such as loading a squadron of drones with blank ammunition, shutting down power to a security system, or planting a tracer in an opponent’s vehicle.",
      },
    },
    {
      id: "trick-of-the-light",
      tier: 5,
      activation: "active-incidental",
      ranked: false,
      source: "shadow-of-the-beanstalk",
      name: { fr: "Jeu de lumière", en: "Trick of the Light" },
      description: {
        fr: "Quand le personnage effectue un test de combat avec une arme laser ou maser, il peut utiliser ce talent pour dépenser [avantage] afin d’infliger un coup supplémentaire avec cette arme, qui inflige les dégâts de base plus des dégâts égaux au nombre total de [succès] obtenus au test. Ce coup peut cibler la cible d’origine ou une autre cible à portée courte de la cible d’origine.",
        en: "When making a combat check with a laser or maser weapon, your character may use this talent to spend [advantage] to inflict one additional hit with this weapon, dealing base damage plus damage equal to the total number of [success] scored on the check. This hit may target the original target or another target within short range of the original target.",
      },
    },
    {
      id: "web-of-knowledge",
      tier: 5,
      activation: "active-action",
      ranked: false,
      source: "shadow-of-the-beanstalk",
      name: { fr: "Toile de connaissances", en: "Web of Knowledge" },
      description: {
        fr: "Une fois par session, le personnage peut effectuer un test de Connaissance (Réseau) Moyen ([difficulté] [difficulté]) lors d’une rencontre sur le Réseau. En cas de réussite, il connaît les noms, la puissance et les autres qualités de toutes les glaces (actives ou désactivées) d’un système auquel il a actuellement accès, ainsi que de tous les autres personnages (sysops et runners) qui accèdent actuellement à ce système.\n\nLe personnage peut dépenser [avantage] [avantage] [avantage] ou [triomphe] sur ce test (qu’il ait réussi ou non) pour ajouter [succès] à tous les tests d’Informatique impliquant ce système qu’il effectue jusqu’à la fin de la rencontre.",
        en: "Once per session your character may make an Average ([difficulty] [difficulty]) Knowledge (Net) check during a Network encounter. If you succeed, your character knows the names, strengths, and other qualities of all ice (active or deactivated) on one system that you currently have access to, as well as all other characters (sysops and runners) that currently are accessing that system.\n\nYour character may spend [advantage] [advantage] [advantage] or [triumph] from this check (whether or not they succeeded) to add [success] to all Computer checks involving that system that they make for the remainder of the encounter.",
      },
    },
  ];
