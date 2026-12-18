import type { OfficialSkill } from "../types.ts";

/**
 * Realms of Terrinoth Skills (pp. 81-83 of the French edition). French only in print: the
 * English text is written for the app, with the setting's published English names.
 */
export const REALMS_OF_TERRINOTH_SKILLS: readonly OfficialSkill[] = [
  {
    id: "knowledge-adventuring",
    name: { fr: "Connaissance (Aventures)", en: "Knowledge (Adventuring)" },
    characteristic: "intellect",
    description: {
      fr: "La vie d’aventurier expose à des dangers exceptionnels et offre des défis uniques. Les aventuriers se précipitent souvent vers les périls que le commun des mortels a tendance à fuir. Les plus expérimentés connaissent des aspects du monde que la plupart des gens ne soupçonneront jamais, et ils apprennent beaucoup au cours de leurs voyages et de leurs quêtes. La compétence Connaissance (Aventures) représente toutes ces choses apprises au fil des expériences vécues, ou bien lors de discussions dans des tavernes avec des amis aventuriers sur les monstres, les ruines hantées et toutes sortes d’autres menaces… et comment les affronter au mieux. Pour de nombreux aventuriers, cette compétence représente une sorte d’instinct acquis au fil du temps ; même s’ils ne savent pas vous expliquer exactement pourquoi, s’ils vous disent que c’est une mauvaise idée de toucher à cette vieille statue, vous feriez mieux de les écouter.",
      en: "The adventuring life exposes a character to exceptional dangers and unique challenges. Adventurers often rush toward the perils that ordinary people tend to flee. The most experienced know aspects of the world that most people will never suspect, and they learn a great deal over the course of their journeys and quests. The Knowledge (Adventuring) skill represents everything learned through lived experience, or through tavern talk with fellow adventurers about monsters, haunted ruins and all manner of other threats… and how best to face them. For many adventurers, this skill is a kind of instinct acquired over time; even if they cannot tell you exactly why, if they say it is a bad idea to touch that old statue, you had better listen.",
    },
    source: "realms-of-terrinoth",
  },
  {
    id: "knowledge-lore",
    name: { fr: "Connaissance (Savoir)", en: "Knowledge (Lore)" },
    characteristic: "intellect",
    description: {
      fr: "Le Savoir représente la connaissance d’un personnage sur la magie, les légendes, la religion… Cela inclut les contes populaires et l’histoire récente, ainsi que les questions obscures et nébuleuses auxquelles seuls les sages réfléchissent. Le Savoir englobe des connaissances spécialisées, savantes et ésotériques qu’on juge généralement assez inutiles. Un personnage avec des rangs dans la compétence Connaissance (Savoir) peut se rappeler les détails de légendes anciennes, reconnaître des icônes religieuses rares et même déterminer si un événement est d’origine magique ou triviale.",
      en: "Lore represents a character’s knowledge of magic, legends, religion and the like. This includes folk tales and recent history, as well as the obscure and nebulous questions that only sages ponder. Lore covers specialized, scholarly and esoteric knowledge that is generally judged rather useless. A character with ranks in the Knowledge (Lore) skill can recall the details of ancient legends, recognize rare religious icons and even tell whether an event has a magical or a mundane origin.",
    },
    source: "realms-of-terrinoth",
  },
  {
    id: "knowledge-geography",
    name: { fr: "Connaissance (Géographie)", en: "Knowledge (Geography)" },
    characteristic: "intellect",
    description: {
      fr: "La géographie représente la compréhension qu’a un personnage des territoires et des différentes cultures qu’on y trouve, y compris les us et coutumes et les lois. Grâce à la géographie, votre personnage maîtrise la lecture de cartes et la cartographie, connaît les différentes règles d’étiquette selon les régions et s’y entend en navigation. Un personnage avec des rangs en Connaissance (Géographie) peut élaborer un itinéraire sur terre ou sur mer, décrire de mémoire les emplacements des villes et monuments principaux, éviter de violer accidentellement les lois locales, et avertir ses alliés de ne pas aborder certains sujets sensibles dans telle ou telle ville.",
      en: "Geography represents a character’s understanding of territories and of the different cultures found there, including customs, traditions and laws. With geography, your character is skilled at reading maps and at cartography, knows the rules of etiquette that differ from region to region, and is at home with navigation. A character with ranks in Knowledge (Geography) can plot a route over land or sea, describe from memory the locations of the major cities and landmarks, avoid accidentally breaking local laws, and warn allies not to bring up certain sensitive subjects in a given town.",
    },
    source: "realms-of-terrinoth",
  },
  {
    id: "knowledge-forbidden",
    name: { fr: "Connaissance (Interdit)", en: "Knowledge (Forbidden)" },
    characteristic: "intellect",
    description: {
      fr: "La compétence Connaissance (Interdit) concerne la magie de sang, la nécromancie, l’Ynfernael et tout autre domaine proscrit. Outre les éléments de nature arcanique, cette compétence couvre toutes les connaissances sur des sujets tenus secrets par les classes dirigeantes et les autorités spirituelles, y compris certains incidents historiques particuliers, des génocides de certaines lignées et l’existence de monstres inavouables. Un personnage avec la compétence Connaissance (Interdit) peut se spécialiser dans un domaine particulier ou papillonner d’un sujet à l’autre, mais il doit faire attention à qui il révèle ses connaissances.",
      en: "The Knowledge (Forbidden) skill concerns blood magic, necromancy, the Ynfernael and every other proscribed field. Besides matters of an arcane nature, this skill covers all knowledge of subjects kept secret by the ruling classes and spiritual authorities, including certain particular historical incidents, the genocide of certain bloodlines and the existence of unspeakable monsters. A character with the Knowledge (Forbidden) skill can specialize in one particular field or flit from subject to subject, but must be careful about whom they reveal their knowledge to.",
    },
    source: "realms-of-terrinoth",
  },
  {
    id: "runes",
    name: { fr: "Runes", en: "Runes" },
    characteristic: "intellect",
    description: {
      fr: "La compétence Runes représente la compréhension qu’a un personnage des éclats runiques et son aptitude à exploiter et contrôler leur magie. Si n’importe qui peut activer un éclat runique pour libérer l’effet magique spécifique de la rune qui y est gravée, un personnage possédant la compétence Runes peut extraire et manipuler ce pouvoir pour obtenir de meilleurs résultats, aux effets plus polyvalents. Bien que seuls quelques rares êtres puissent contrôler la magie brute, la plupart des individus en ont le potentiel, qu’il leur faut développer à force d’étude et de pratique, pour exploiter les éclats runiques.",
      en: "The Runes skill represents a character’s understanding of runic shards and their ability to harness and control their magic. While anyone can activate a runic shard to release the specific magical effect of the rune engraved on it, a character with the Runes skill can draw out and manipulate that power to achieve better results with more versatile effects. Although only a few rare beings can control raw magic, most individuals have the potential, which they must develop through study and practice, to harness runic shards.",
    },
    source: "realms-of-terrinoth",
  },
  {
    id: "verse",
    name: { fr: "Virtuosité", en: "Verse" },
    characteristic: "presence",
    description: {
      fr: "La compétence Virtuosité est l’aptitude d’un personnage à obtenir des effets magiques grâce à la poésie, au chant ou à une performance artistique. La plupart de ceux qui utilisent cette compétence apprennent leur répertoire et leurs techniques par cœur, puis composent et improvisent d’instinct. Contrairement à d’autres, la compétence magique Virtuosité est définie par des méthodes et pratiques distinctives. Elle peut puiser dans les mêmes sources de pouvoir que les compétences magiques Arcanes, Divin ou Origines, en fonction de la culture du personnage et des traditions dont il s’inspire. Un personnage avec des rangs dans la compétence Virtuosité peut déclencher des effets surnaturels en chantant, en jouant de la musique ou en offrant tout autre type de représentation en apparence ordinaire.",
      en: "The Verse skill is a character’s ability to achieve magical effects through poetry, song or artistic performance. Most of those who use this skill learn their repertoire and techniques by heart, then compose and improvise by instinct. Unlike others, the Verse magic skill is defined by distinctive methods and practices. It can draw on the same sources of power as the Arcana, Divine or Primal magic skills, depending on the character’s culture and the traditions they draw from. A character with ranks in the Verse skill can trigger supernatural effects by singing, playing music or giving any other seemingly ordinary kind of performance.",
    },
    source: "realms-of-terrinoth",
  },
];
