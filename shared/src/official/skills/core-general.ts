import type { OfficialSkill } from "../types.ts";

/** Core Rulebook general Skills (pp. 57-66 of the English edition). */
export const CORE_GENERAL_SKILLS: readonly OfficialSkill[] = [
  {
    id: "alchemy",
    name: { fr: "Alchimie", en: "Alchemy" },
    characteristic: "intellect",
    description: {
      fr: "Cette compétence regroupe la connaissance et les techniques nécessaires à l’élaboration de potions et d’élixirs. Bien que l’Alchimie ne soit pas une compétence magique, les effets des potions peuvent receler une certaine magie, si l’univers s’y prête. Les limitations des créations alchimiques sont laissées à l’appréciation du MJ, qui décidera de la difficulté des tests selon la puissance du breuvage en préparation. Cette compétence devrait être réservée aux univers fantasy, steampunk et guerre uchronique.",
      en: "Alchemy encompasses the knowledge and techniques to brew potions and elixirs. Although Alchemy isn’t considered a magic skill, the effects of your concoctions may approximate or even truly be magical, depending on the campaign setting. The limits of alchemical creations are up to your GM, who will assign difficulties to Alchemy checks appropriate to the potency of the brew. This skill should be used in the fantasy, steampunk, and weird war settings.",
    },
    source: "core",
  },
  {
    id: "astrocartography",
    name: { fr: "Astrocartographie", en: "Astrocartography" },
    characteristic: "intellect",
    description: {
      fr: "Une galaxie, c’est vaste, et les personnages d’un univers de space opera risquent de la traverser souvent, et peut-être même d’en visiter plusieurs. Cette compétence couvre le fait de lire et d'établir des cartes, y compris s’il est question de cartographier un système encore inconnu. Cette compétence indique également la faculté d’un personnage à décider de l’itinéraire d’un voyage interstellaire. Cette compétence devrait être réservée aux univers space opera.",
      en: "A galaxy is a big place, and characters in a space opera game often traverse one (or more) quite a lot. The Astrocartography skill covers the understanding, use, and development of star charts, including mapping undiscovered systems. It also covers your character plotting courses for interstellar travel. You should use this skill in the space opera setting.",
    },
    source: "core",
  },
  {
    id: "athletics",
    name: { fr: "Athlétisme", en: "Athletics" },
    characteristic: "brawn",
    description: {
      fr: "Les personnages mènent des vies passionnantes, et accomplissent de nombreux exploits physiques. Ils combattent au pistolet, mais sont tout aussi souvent amenés à escalader des parois, à nager dans des rivières tumultueuses ou à sauter par dessus de profondes crevasses. L’Athlétisme détermine à quel point ils sont doués dans de telles situations. C’est une mesure de la condition physique générale de chacun. Ceux qui s’entraînent régulièrement, comme les militaires, ont un rang élevé. Cette compétence convient à tous les univers.",
      en: "Your group’s characters lead dramatic lives filled with constant physical feats. Sometimes they’ll be fighting an opponent with a gun, but just as often they’ll be climbing mountains, swimming across raging rivers, and leaping across chasms. The Athletics skill determines how well characters perform these actions. It serves as a measure of your character’s overall fitness and physical conditioning. Those who actively engage in a regimen of physical training, such as field infantry or scouts, are the most likely to have a high rank in Athletics. You should use this skill in all settings.",
    },
    source: "core",
  },
  {
    id: "computers",
    name: { fr: "Informatique", en: "Computers" },
    characteristic: "intellect",
    description: {
      fr: "Cette compétence permet à un personnage d’utiliser efficacement les ordinateurs et les systèmes électroniques, éventuellement en enfreignant complètement les instructions du fabricant. Autant dire que cela ouvre la porte au piratage, à la cryptographie ou au détournement de systèmes de sécurité. De plus, un rang élevé signifie qu’un personnage peut créer son propre ordinateur, écrire des programmes complexes, concevoir des systèmes de sécurité ou (selon le cas) générer une IA capable d’accomplir des tâches simples. Cette compétence devrait être réservée aux univers monde contemporain, science-fiction ou space opera.",
      en: "The Computers skill grants your character proficiency in the operation of computers and electronic systems. Possessing a lot of ranks in Computers might allow your character to build computer systems, write complex programs, design security systems, or even (depending on just how advanced your setting is) create lightweight AI for running simple constructs. In addition, the Computers skill allows your character to manipulate computerized systems in ways that might be considered outside of the manufacturer’s specs. In other words, it allows your character to do risky, possibly illegal things like hacking, encoding and decoding encryption, and bypassing security systems. You should use this skill in the modern day, science fiction, and space opera settings.",
    },
    source: "core",
  },
  {
    id: "cool",
    name: { fr: "Calme", en: "Cool" },
    characteristic: "presence",
    description: {
      fr: "Rester calme et garder un visage serein ou se montrer plus patient qu’un adversaire, voici à quoi peut servir cette compétence. Elle est plutôt défensive, car elle permet de résister à une tentative de persuasion. Elle représente aussi la manière dont un personnage est perçu par son entourage. S’il veut cacher que quelque chose l’affecte, il pourra ainsi garder ses émotions pour lui. Même si le Calme n’est pas une compétence sociale, elle est souvent utile lors des rencontres sociales. Si le joueur souhaite que son personnage soit très efficace lors de ces rencontres, il devrait investir dans cette compétence. Cette compétence convient à tous les univers.",
      en: "Staying calm and maintaining composure, outwaiting an opponent, generally being cool: these exemplify things your character does with the Cool skill. Cool is something of a defensive skill in nature, since it most often comes up as the skill your character uses to resist attempts to sway or affect them. Cool also represents how your character appears to other people. If your character doesn’t want to show that something affected them, they would use the Cool skill to keep their emotions invisible. Even though Cool isn’t a social skill, it is often used in social encounters. If you want to make a character who is particularly effective in social encounters, you may want to invest in Cool. You should use this skill in all settings.",
    },
    source: "core",
  },
  {
    id: "coordination",
    name: { fr: "Coordination", en: "Coordination" },
    characteristic: "agility",
    description: {
      fr: "Au cours de leurs aventures, les personnages pourraient avoir besoin de garder leur équilibre sur des surfaces inégales, de se glisser dans des ouvertures étroites ou d’atterrir sans se faire mal après une chute. Ce genre de situations demande un bon sens de l’équilibre et une grande souplesse, qui sont compris dans la compétence Coordination, comme l’est la coordination main-œil. Cette compétence convient à tous les univers.",
      en: "In the course of adventures, characters sometimes find themselves needing to stay stable on unsteady surfaces, crawl through narrow openings, or even land safely after a fall. Overcoming these types of challenges requires a sense of balance and a heightened degree of flexibility, both of which are represented by the Coordination skill. Coordination serves as a measure of your character’s flexibility, sure-footedness, and hand-eye coordination. You should use this skill in all settings.",
    },
    source: "core",
  },
  {
    id: "discipline",
    name: { fr: "Sang-froid", en: "Discipline" },
    characteristic: "willpower",
    description: {
      fr: "C’est la capacité à se concentrer sans se laisser déranger par ses propres pensées, à rester maître de soi. Un personnage comptera aussi sur son Sang-froid pour surmonter sa peur et garder son aplomb face aux situations horrifiantes, résister aux menaces et aux tentatives de coercition, ou désobéir aux ordres. Enfin, si le personnage possède des pouvoirs psychiques, le Sang-froid l’aidera à contrôler ces arts mentaux. Cette compétence convient à tous les univers.",
      en: "Discipline is your character’s ability to focus their mind and quiet their thoughts. Discipline represents your character’s maintaining self-mastery and focus, specifically. Your character also uses Discipline to overcome fear or terror and stay calm in the face of the horrifying. In addition, Discipline represents your character’s mental fortitude to resist threats or coercion, or to disobey orders. Finally, in settings with psychic powers, characters may use Discipline to control those mental arts. You should use this skill in all settings.",
    },
    source: "core",
  },
  {
    id: "driving",
    name: { fr: "Conduite", en: "Driving" },
    characteristic: "agility",
    description: {
      fr: "La Conduite concerne tous les véhicules terrestres, que ce soient de simples voitures, d’immenses trains ou des capsules futuristes extrêmement rapides. Bien entendu, le moyen de locomotion dépend de l’univers, mais, s’il possède un moteur et se déplace sur le sol, Conduite est la compétence à utiliser. Cette compétence devrait être réservée aux univers steampunk, guerre uchronique, monde contemporain, science-fiction et space opera.",
      en: "The Driving skill includes the operation of all ground-based vehicles, from simple automobiles to multi-car locomotives to high-speed futuristic driving pods. The types of vehicles depend a lot on the setting, of course. Regardless, if something uses a motor and traverses land, this is the skill you’ll use to operate it. You should use this skill in the steampunk, weird war, modern day, science fiction, and space opera settings.",
    },
    source: "core",
  },
  {
    id: "mechanics",
    name: { fr: "Mécanique", en: "Mechanics" },
    characteristic: "intellect",
    description: {
      fr: "Cette compétence permet à un personnage de construire, démonter, réparer ou modifier tout ce qui est mécanique, qu’il s’agisse d’une radio en panne ou d’un gyrocoptère accidenté. Elle sert aussi à aller à la casse récupérer des pièces, ériger des fortifications ou trouver comment améliorer une pompe à eau, pourvu que le personnage utilise un marteau ou une clé à molette. Selon l’univers, cette compétence aura donc des domaines d’application différents. Dans un monde doté d’une faible technologie, comme la fantasy, elle peut même être renommée et concerner les forgerons et les artisans. Cette compétence convient à tous les univers.",
      en: "The Mechanics skill allows your character to build, disassemble, repair, or modify just about anything mechanical, from a broken radio to a wrecked gyrocopter. In addition, the Mechanics skill is used when salvaging technology, building fortifications, or troubleshooting a malfunctioning water pump, or any time your character needs to swing a hammer or turn a wrench. Depending on the setting, this skill may focus on different elements. In a fantasy or other low-technology setting, this skill may cover smithing and crafting (and could potentially be called something more appropriate). You should use this skill in all settings.",
    },
    source: "core",
  },
  {
    id: "medicine",
    name: { fr: "Médecine", en: "Medicine" },
    characteristic: "intellect",
    description: {
      fr: "Au cours de leurs aventures, les personnages se blesseront ; coupures, bleus, os cassés ou blessures par balle seront monnaie courante. La compétence Médecine permet de soigner les personnages. Elle est nécessaire pour guérir un être organique, pratiquer un acte chirurgical, et installer des équipements cybernétiques. Elle permet également de travailler sur des poisons, des maladies, des parasites ou des drogues. Cette compétence convient à tous les univers.",
      en: "In the course of their adventures, we expect your character to suffer injuries: everything from cuts and bruises to broken bones and bullet wounds. Medicine gets your character and their friends back on their feet. Any attempt to heal an organic character requires Medicine, as do other medical procedures such as elective surgery and installing cybernetics, and working with poisons, diseases, parasites, and drugs. You should use this skill in all settings.",
    },
    source: "core",
  },
  {
    id: "operating",
    name: { fr: "Manœuvre d’engins", en: "Operating" },
    characteristic: "intellect",
    description: {
      fr: "Parfois, un véhicule est si gros que de bons réflexes et une main ferme ne suffisent plus. Pour manœuvrer de tels véhicules, un personnage a besoin d’une formation, d’un esprit vif et de l’aptitude à tenir compte d’un grand nombre de facteurs ; il utilise la compétence Manœuvre d’engins. Celle-ci représente l’aptitude à conduire ou piloter des véhicules imposants, que ce soient des bateaux, des dirigeables ou des vaisseaux spatiaux (finalement, tout ce qui nécessite un équipage). Dans un univers peu technologique, un personnage peut s’en servir pour naviguer à bord d’un voilier et, dans un monde steampunk, un zeppelin. Dans les univers monde contemporain ou guerre uchronique, il peut s’agir d’un navire marchand ou d’un sous-marin. Enfin, pour la science-fiction et le space opera, il sera question de vaisseaux spatiaux. Cette compétence convient à tous les univers.",
      en: "Sometimes, a vehicle is so big that quick reflexes and a steady hand aren’t enough to operate it. When using these sorts of vehicles, for which your character needs training, a sharp mind, and the ability to keep track of a lot of information, your character employs the Operating skill. Operating represents your character’s ability to drive, pilot, fly, or sail anything big. Ships, dirigibles, and spaceships (really, anything with a crew) all require the Operating skill. In low-tech settings, your character may use this skill to steer and sail a sailing ship. In steampunk settings, Operating could be used to pilot a war zeppelin. In modern day or weird war settings, your character needs this skill to sail a merchant steamer or pilot a submarine. In the science fiction or space opera settings, your character uses Operating to pilot large spaceships. You should use this skill in all settings.",
    },
    source: "core",
  },
  {
    id: "perception",
    name: { fr: "Perception", en: "Perception" },
    characteristic: "cunning",
    description: {
      fr: "Dès qu’un personnage tente consciemment d’étudier son environnement, de chercher des indices sur une scène de crime ou de repérer des ennemis à couvert, il compte sur sa Perception. Cette compétence représente son utilisation consciente de ses cinq sens pour analyser les alentours (un extraterrestre pourrait d’ailleurs en avoir plus que cinq). Dans tous les cas, la Perception est l’utilisation active des sens. Cette compétence convient à tous les univers.",
      en: "When your character wants to make an active attempt to study their surroundings, notice clues in a crime scene, or search for hidden foes, they use the Perception skill to do so. Perception represents your character’s conscious use of all five senses to observe their environment (or, if you’re playing some sort of alien species, your character may have more than five). In any case, the most important point is that Perception represents your character’s active use of these senses. You should use this skill in all settings.",
    },
    source: "core",
  },
  {
    id: "piloting",
    name: { fr: "Pilotage", en: "Piloting" },
    characteristic: "agility",
    description: {
      fr: "Cette compétence concerne la pilotage de véhicules aériens, pourvu que cela nécessite des réflexes et une bonne coordination, qu’il s’agisse de gyrocoptères, d’hélicoptères, de jets, de planeurs, de chasseurs spatiaux ou de navettes qui larguent des satellites dans l’espace. Tout comme pour la Conduite, le type de véhicule dépend de l’univers. Mais, quel que soit le cas, si quelque chose vole dans l’air ou dans l’espace et demande que le pilote ait de bons réflexes et une main ferme sur le manche (ou son équivalent), c’est la compétence requise. Cette compétence devrait être réservée aux univers guerre uchronique, monde contemporain, science-fiction ou space opera. Si un monde steampunk propose des gyrocoptères et d’autres petits véhicules volants, plutôt que d’imposants vaisseaux, cette compétence peut également convenir.",
      en: "This skill covers the operation of any aerial vehicle that requires reflexes and hand-eye coordination to operate, from gyrocopters and helicopters, to jet fighters and gliders, all the way up to starfighters and space-capable drop ships. As with the Driving skill, the type of vehicles involved depend on the setting. Regardless, if something flies through the air or through space and requires a pilot with quick reflexes and a hot hand on the throttle and joystick (or their equivalent), then you’ll need Piloting to operate it! This skill should be used in the weird war, modern day, science fiction, and space opera settings. (You can also use it in the steampunk setting if there are gyrocopters or other personal flying vehicles other than large, rigid airships.)",
    },
    source: "core",
  },
  {
    id: "resilience",
    name: { fr: "Résistance", en: "Resilience" },
    characteristic: "brawn",
    description: {
      fr: "Lorsque les choses se corsent, les plus robustes comptent sur leur Résistance pour s’en sortir. Celle-ci représente leur aptitude à surmonter la douleur et la fatigue. Ceux qui ont un rang élevé en Résistance survivent mieux aux poisons, aux maladies ou aux environnements hostiles. Quand un personnage arrive en titubant dans un petit village d’Alaska après avoir erré deux semaines dans la toundra glacée, il peut remercier sa Résistance. Cette compétence convient à tous les univers.",
      en: "When the going gets tough, the tough rely on their Resilience skill to keep going. Resilience represents your character’s ability to overcome pain and fight through fatigue. Characters with ranks in Resilience are also better at resisting poisons and diseases, and surviving hostile environments. When your character stumbles into a small Alaskan town after surviving two weeks on the frozen tundra, they have their Resilience skill to thank. You should use this skill in all settings.",
    },
    source: "core",
  },
  {
    id: "riding",
    name: { fr: "Équitation", en: "Riding" },
    characteristic: "agility",
    description: {
      fr: "Tôt ou tard, les personnages qui évoluent dans un environnement de fantasy voudront une monture, probablement un cheval, mais la même compétence convient aux ânes ou aux insectes géants. Dans la plupart des univers, il est bon de présumer que tout le monde est capable de monter un cheval sellé et qu’un test ne sera nécessaire que pour les poursuites, les courses ou les circonstances dangereuses. Cette compétence devrait être réservée aux univers fantasy et steampunk. Dans les autres univers, où l’équitation est moins fréquente, Survie peut convenir.",
      en: "Sooner or later, characters in a fantasy campaign are going to want to use mounts. These are most likely horses, but the same skill is used for riding anything from donkeys to giant insects. In most settings, it can be assumed that everyone knows the basics of riding a saddled horse, and a skill check is only required for pursuits, races, or riding in dangerous conditions. You should use this skill for the fantasy and steampunk settings (in other settings, where riding is not an everyday occurrence, you can use the Survival skill to ride and handle animals).",
    },
    source: "core",
  },
  {
    id: "skulduggery",
    name: { fr: "Magouilles", en: "Skulduggery" },
    characteristic: "cunning",
    description: {
      fr: "La plupart des jeux de rôle contiennent des passages où les personnages désarment des pièges, crochètent des serrures ou s’échappent de prison (quand tout le reste échoue). Dans Genesys, tout cela relève de la compétence Magouilles, qui recouvre une série de compétences nécessaires aux entreprises secrètes ou criminelles. Si un joueur veut interpréter un « voleur » ou un « renégat », c’est assurément la compétence qu’il lui faut. Cette compétence convient à tous les univers.",
      en: "Most roleplaying games have a long and storied tradition of characters disarming traps, picking locks, and (if those tasks fail) breaking out of prison. In our game, characters perform those activities with the Skulduggery skill. Skulduggery covers a combination of skills your character would use to engage in covert or criminal activity. If you’re building a character you’d consider a “thief” or “rogue,” this is one skill you should pick up. You should use this skill in all settings.",
    },
    source: "core",
  },
  {
    id: "stealth",
    name: { fr: "Discrétion", en: "Stealth" },
    characteristic: "agility",
    description: {
      fr: "Cette compétence sert à passer inaperçu. Même si cela semble simple, elle concerne des activités bien précises. Ceci dit, comme la Discrétion est importante dans de très nombreux scénarios, il est conseillé aux joueurs d’investir dans cette compétence. Cette compétence convient à tous les univers.",
      en: "When your character wants to act unnoticed by anyone else, they use the Stealth skill. In many ways, Stealth is one of the simpler skills, and it covers a pretty specific set of activities. However, being stealthy is something that comes up in many roleplaying games, so it tends to be a very useful skill to invest in. You should use this skill in all settings.",
    },
    source: "core",
  },
  {
    id: "streetwise",
    name: { fr: "Système D", en: "Streetwise" },
    characteristic: "cunning",
    description: {
      fr: "Qu’on appelle ça l'« école de la rue », la « démerde » ou qu’on y voie une sorte d’instinct, le Système D est l’aptitude d’un personnage à survivre, voire à prospérer, dans des environnements urbains dangereux. Il saura d’instinct comment opèrent les criminels, quels endroits éviter le soir, où obtenir des drogues ou des services illégaux, ainsi que tout autre renseignement qui lui permettra de naviguer dans les bas-fonds d’une métropole. D’une certaine manière, le Système D est le pendant urbain de la Survie : les deux couvrent les mêmes activités, mais dans des milieux différents. Cette compétence convient à tous les univers.",
      en: "Some call it the “school of hard knocks,” while others refer to it as “street smarts” or “gut instincts,” but in all cases, the Streetwise skill is your character’s ability to survive and thrive in rough and dangerous urban areas. If your character has ranks in Streetwise, they instinctively know how criminals tend to operate, which locations to avoid after dark, where to go to obtain illicit drugs and services, and other information crucial for making their way in the seedy underbelly of a major city. In many ways, Streetwise can be thought of as the urban counterpart to Survival. They both represent many of the same activities, but Streetwise applies to urban areas, while Survival applies to the wilderness. You should use this skill in all settings.",
    },
    source: "core",
  },
  {
    id: "survival",
    name: { fr: "Survie", en: "Survival" },
    characteristic: "cunning",
    description: {
      fr: "Un personnage doit connaître bien des choses s’il veut survivre en pleine nature et, plus son rang sera élevé, plus il aura de chance de s’en sortir. Cette compétence mesure son aptitude à trouver eau et nourriture, à chasser et dépecer les animaux, à subsister dans des conditions difficiles, dans un monde où les supermarchés n’existent pas. D’une certaine manière, la Survie est l’équivalent du Système D : les deux couvrent les mêmes activités, mais dans un milieu différent. Cette compétence convient à tous les univers.",
      en: "There are a thousand tricks your character needs to master in order to survive in the wilderness, and the more ranks in Survival they have, the more likely they are to know them. The Survival skill covers your character’s ability to find food and water, cope with dangerous conditions, hunt and skin animals, and, well, survive in any location that doesn’t have a supermarket on the corner. In many ways, you can think of Survival as the rural counterpart to Streetwise. They both represent many of the same activities, but Survival applies to the wilderness, while Streetwise applies to the big city. You should use this skill in all settings.",
    },
    source: "core",
  },
  {
    id: "vigilance",
    name: { fr: "Vigilance", en: "Vigilance" },
    characteristic: "willpower",
    description: {
      fr: "Cette compétence représente l’aptitude d’un personnage à être conscient de son environnement à tout moment, sans faire d’effort. Un rang élevé en Vigilance lui permettra de détecter les menaces de son environnement, de « tomber » sur les indices les plus infimes, et de repérer les mensonges qu’on aimerait lui faire croire. Comme le montre cette description, contrairement aux autres compétences, la Vigilance est plutôt passive. Elle s’applique lorsque le personnage ne s’attend pas à une menace, ne cherche pas spécialement d’indice ou n’est pas conscient qu’une chose importante se trame. C’est pour cette raison que nous l’utilisons pour déterminer l’initiative lors des combats où le personnage est pris par surprise, pour voir à quel point il prêtait attention à son environnement. Cela signifie aussi que, si le MJ demande à un joueur d’effectuer un test de Vigilance, celui-ci peut être sûr que le MJ prépare quelque chose. Cependant, le personnage ne se doutera de rien (à moins de réussir le test). La Vigilance est également nécessaire dans certains tests opposés de compétences sociales (et notamment la Tromperie). Cette compétence convient à tous les univers.",
      en: "Vigilance represents the ability to be constantly aware of your surroundings, often without consciously making the effort. Characters with ranks in Vigilance are more likely to spot threats in their environment, notice important clues out of the corner of their eye, and catch lies as they’re being told. You probably noticed from the description that Vigilance, more than most other skills, is a bit of a passive skill. In fact, Vigilance is supposed to be used when your character doesn’t expect a threat, isn’t looking for a clue, or is otherwise unaware of something important. This is why we use it to determine Initiative in combat when a character is surprised, to see how much that character was paying attention. It also means that when your GM asks you to make a Vigilance check, you may suspect that something is up. Your character, however, shouldn’t be suspicious (unless they pass the check!) Vigilance is also one of skills that you use to oppose certain social skill checks (primarily Deception) when those checks target your character. You should use this skill in all settings.",
    },
    source: "core",
  },
];
