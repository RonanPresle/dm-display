import type { OfficialSkill } from "../types.ts";

/**
 * Shadow of the Beanstalk Skills (pp. 42-44 of the English edition). English only in print:
 * the French text is written for the app, with the Core Rulebook's terms.
 *
 * Its Knowledge (Science) differs from the Expanded Player's Guide one, so its id carries the
 * book.
 */
export const SHADOW_OF_THE_BEANSTALK_SKILLS: readonly OfficialSkill[] = [
  {
    id: "knowledge-science-beanstalk",
    name: { fr: "Connaissance (Science)", en: "Knowledge (Science)" },
    characteristic: "intellect",
    description: {
      fr: "La science a fait de grandes découvertes, dont les résultats entourent les citoyens de New Angeles. Des technologies nouvelles comme l’énergie de fusion, les clones, les bioroïdes, l’ascenseur spatial et le Réseau ont profondément changé la vie des gens ordinaires. Et alors même que la société s’emploie à perfectionner ces technologies, les scientifiques et les chercheurs continuent de chercher le prochain grand bond dans notre compréhension de l’univers. Connaissance (Science) représente la compréhension des diverses disciplines scientifiques, des mathématiques et du fonctionnement des technologies anciennes et nouvelles. Elle représente le savoir « livresque » d’un personnage, celui qu’on apprend à l’école.",
      en: "Science has made great discoveries, the results of which are all around the citizens of New Angeles. New technologies such as fusion power, clones, bioroids, the space elevator, and the Net have fundamentally changed the lives of ordinary people. And even as society works to perfect these technologies, scientists and researchers continue to search for the next great leap in our understanding of the universe. Knowledge (Science) represents an understanding of the various scientific disciplines, mathematics, and the workings of old and new technologies. This represents a character’s “book smarts” and is the kind of knowledge one would learn in school.",
    },
    source: "shadow-of-the-beanstalk",
  },
  {
    id: "knowledge-society",
    name: { fr: "Connaissance (Société)", en: "Knowledge (Society)" },
    characteristic: "intellect",
    description: {
      fr: "Cette compétence recouvre deux aspects distincts. Le premier est la connaissance des sociétés en général et de leur fonctionnement, ce qui peut inclure la théorie économique, la sociologie, le droit et ainsi de suite. Le second est l’information sur la société dans laquelle vit le personnage, en l’occurrence celle de New Angeles. Cela comprend qui est Miranda Rhapsody et quels sont ses plus grands succès, les traits distinctifs de chaque quartier de New Angeles, la différence entre le niveau de la place et les bas-fonds, et le temps qu’il faut pour aller de la Racine au Château en nacelle.",
      en: "This skill has two distinct aspects that it governs. The first is knowledge about societies in general and how they function, which can include economic theory, sociology, law, and the like. The second aspect is information about the society your character lives in, specifically the society of New Angeles. This includes information on who Miranda Rhapsody is and what her greatest hits are, the distinguishing features of each New Angeles district, the difference between plaza level and the undercity, and how long it takes to get from the Root to the Castle on a beanpod.",
    },
    source: "shadow-of-the-beanstalk",
  },
  {
    id: "knowledge-the-net",
    name: { fr: "Connaissance (Le Réseau)", en: "Knowledge (The Net)" },
    characteristic: "intellect",
    description: {
      fr: "De nos jours, le Réseau est devenu bien plus que les internets d’autrefois. À tous égards, c’est un monde à part entière, qui grandit et change, avec ses propres habitants et ses propres dangers, en parallèle du nôtre. Savoir comprendre et parcourir le Réseau est une compétence de plus en plus précieuse, comme peuvent en témoigner de nombreux runners et explorateurs du Réseau. Cette compétence représente la connaissance du personnage sur tout ce qui touche au Réseau, des informations sur les dangers de certaines glaces à l’emplacement de sous-serveurs particuliers et d’espaces de discussion du Réseau de l’ombre.",
      en: "These days, the Network has become far more than the internets of years past. For all intents and purposes, it is its own world, growing and changing, with its own inhabitants and dangers, all paralleling our own. Being able to understand and navigate the Net is an increasingly valuable skill, as many runners and netsplorers can attest. This skill represents your character’s knowledge about anything Net-related, from information on the dangers of specific pieces of ice, to the location of particular subservers and Shadow Net chatspaces.",
    },
    source: "shadow-of-the-beanstalk",
  },
  {
    id: "computers-hacking",
    name: { fr: "Informatique (Piratage)", en: "Computers (Hacking)" },
    characteristic: "intellect",
    description: {
      fr: "Le Piratage représente tous les usages offensifs et destructeurs de la compétence Informatique présentée dans le livre de base Genesys. Il couvre toute tentative de décryptage électronique, d’intrusion ou, bien sûr, de course sur les serveurs et de destruction de glaces. Tout runner digne de ce nom sera bon en Piratage. Cependant, la plupart des personnages qui passent un temps raisonnable à travailler avec des ordinateurs et à programmer connaîtront au moins un peu cette compétence.",
      en: "Hacking represents any offensive and destructive uses of the Computers skill presented in the Genesys Core Rulebook. It covers any attempts at electronic code breaking, intrusion or, of course, running on servers and breaking ice. Any runner worth the title is going to be good at Hacking. However, most characters who spend a decent amount of time working with computers and programming are going to at least be familiar with this skill.",
    },
    source: "shadow-of-the-beanstalk",
  },
  {
    id: "computers-sysops",
    name: {
      fr: "Informatique (Administration système)",
      en: "Computers (Sysops)",
    },
    characteristic: "intellect",
    description: {
      fr: "Si le Piratage représente les usages offensifs ou destructeurs de la compétence Informatique, l’Administration système en représente les usages défensifs et constructifs. Son usage le plus courant est de défendre des systèmes informatiques contre les runners, les virus et autres intrusions. Mais elle peut aussi servir à écrire des programmes, à activer et améliorer des glaces et d’autres contre-mesures, et à remonter la piste d’une tentative de piratage jusqu’à sa source. Même si les administrateurs système en font le plus grand usage, presque tous ceux qui travaillent avec des ordinateurs et de la programmation ont besoin d’en avoir au moins quelques notions.",
      en: "If Hacking represents offensive or destructive uses of the Computers skill, Sysops represents its defensive and constructive uses. The most prominent use of Sysops is to defend computer systems against runners, viruses, and other intrusions. However, Sysops can also be used to build computer programs, activate and improve ice and other countermeasures, and trace hacking attempts back to their source. While systems operators and administrators get the most use out of this skill, pretty much everyone who works with computers and programming needs at least some understanding of it.",
    },
    source: "shadow-of-the-beanstalk",
  },
];
