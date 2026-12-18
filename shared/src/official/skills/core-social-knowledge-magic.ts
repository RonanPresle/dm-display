import type { OfficialSkill } from "../types.ts";

/**
 * Core Rulebook social, knowledge and magic Skills (pp. 55-57, 66 and 70-71 of the English
 * edition).
 */
export const CORE_SOCIAL_KNOWLEDGE_MAGIC_SKILLS: readonly OfficialSkill[] = [
  {
    id: "charm",
    name: { fr: "Charme", en: "Charm" },
    characteristic: "presence",
    description: {
      fr: "Savoir complimenter, flatter, séduire et être apprécié revêt une grande importance pour beaucoup de personnages. Ceux qui cherchent à être aimés et populaires ou qui veulent persuader les autres afin de servir leurs desseins compteront sur leur Charme. Un rang élevé en Charme peut signifier qu’un personnage n’est qu’un vil flatteur, ou qu’il est au contraire un être foncièrement aimable.",
      en: "The ability to compliment, flatter, woo, and generally make other people like you is something that’s pretty important to a lot of player characters. For characters who want to be likable, popular, and good at persuading other people to do what they want them to do, Charm is the skill they rely on. A character with a lot of ranks in Charm may be unctuous and insincerely flattering, or maybe they’re just a genuinely nice person.",
    },
    source: "core",
  },
  {
    id: "coercion",
    name: { fr: "Coercition", en: "Coercion" },
    characteristic: "willpower",
    description: {
      fr: "Pour certains, le seul moyen de se faire respecter consiste à se faire craindre. D’autres ont appris que vociférer et menacer d’en venir aux mains leur permet d’arriver à leurs fins. Quand un personnage tente de se faire obéir en usant de menaces ou d’intimidation physique, il utilise cette compétence. Les personnages qui ont un rang élevé en Coercition sont souvent intimidants, effrayants, voire maléfiques. Cependant, même des gens aimables peuvent compter sur la Coercition pour obtenir ce qu’ils veulent sans effusion de sang.",
      en: "Some people believe that the only way to maintain respect is to be feared. Others have learned that the best way to get what they want is through screaming and the threat of violence. When your character attempts to instill obedience in a target through the use of threats or acts of physical intimidation, they use the Coercion skill. Characters with multiple ranks in Coercion are often intimidating, scary, or even evil individuals. However, even good-hearted people may use Coercion to intimidate opponents so they can win a fight without bloodshed.",
    },
    source: "core",
  },
  {
    id: "deception",
    name: { fr: "Tromperie", en: "Deception" },
    characteristic: "cunning",
    description: {
      fr: "Le personnage utilise cette compétence pour mentir à quelqu’un ou le duper, ce qui en fait l’une des compétences les plus simples à utiliser. Par contre, l’une des choses à garder en tête est que, même si le mensonge est le moyen le plus fréquent de duper quelqu’un, ce n’est pas le seul. Le personnage pourrait préférer relater certains faits et en omettre d’autres, ou choisir une tournure de phrase ambiguë. Bien qu’il ait techniquement dit la vérité, il recourt tout de même à la Tromperie.",
      en: "When your character needs to lie to someone, they use Deception. In fact, the Deception skill covers most attempts to fool or deceive someone, which makes the skill one of the more straightforward skills to use. One thing you should keep in mind, though, is that although lying is one of the most common ways to deceive someone, it’s not the only way. Your character may attempt to trick someone by only telling them certain facts and omitting others, or by using a misleading phrase. But even if you argue that your character technically told the truth, their actions still fall into the category of Deception.",
    },
    source: "core",
  },
  {
    id: "leadership",
    name: { fr: "Commandement", en: "Leadership" },
    characteristic: "presence",
    description: {
      fr: "Même si certains utilisent la servilité ou la peur, les meilleurs meneurs donnent force et inspiration à leurs troupes grâce à un mélange de charisme, de bravoure, et de forte personnalité. Le Commandement représente l’ensemble de ces qualités. Pour simplifier, il s’agit de savoir prendre les bonnes décisions, d’agir rapidement et sans hésitation, d’inspirer loyauté et respect à ses subordonnés. Bien évidemment, les militaires hauts gradés comptent sur leur Commandement, tout comme les politiciens, les patrons d’entreprises… ou les mafieux.",
      en: "While some may follow out of a sense of duty or fear, good leaders inspire their followers through a combination of charisma, bravery, and forceful personality. We represent this quality through the Leadership skill. Basically, Leadership is a combination of making smart decisions, being firm and decisive when doing so, and instilling a sense of loyalty and respect in your subordinates. Leadership also represents your character knowing the right decisions to make when authority is called for. Obviously, military commanders rely on Leadership, as do politicians, business owners, and even crime bosses.",
    },
    source: "core",
  },
  {
    id: "negotiation",
    name: { fr: "Négociation", en: "Negotiation" },
    characteristic: "presence",
    description: {
      fr: "Lorsqu’un personnage veut conclure un accord, il utilisera la Négociation. Si la Coercition consiste à menacer autrui, la Tromperie à mentir, le Charme à séduire, le Commandement à donner des ordres, alors la Négociation est l’art de convaincre quelqu’un, en lui accordant ce qu’il veut en retour, de céder à un personnage ce qu’il désire, ou de faire ce qu’il souhaite. Savoir négocier, c’est l’art d’obtenir le maximum en offrant la plus petite contrepartie possible.",
      en: "When your character wants to make a deal, they’re going to use Negotiation. If Coercion is threatening someone, Deception is lying to someone, Charm is sweet-talking someone, and Leadership is telling someone what to do, Negotiation is convincing someone to do what you want by giving them something they want in return. The skill in Negotiation comes from getting as much as you can out of a deal while offering as little as possible to the person you negotiate with.",
    },
    source: "core",
  },
  {
    id: "knowledge",
    name: { fr: "Connaissance", en: "Knowledge" },
    characteristic: "intellect",
    description: {
      fr: "Dans Genesys, nous n’avons qu’une seule compétence liée aux savoirs, que nous avons intitulée, très logiquement, connaissance. Elle est très générale et regroupe tout ce qu’un personnage est supposé savoir, que ce soit sur la physique, la biologie, la mécanique quantique, l’histoire de l’art ou la philosophie. Tous les personnages ne seront pas des prodiges en mathématiques doublés de philosophes et d’historiens ; il appartient donc au joueur de décider dans quel domaine son personnage se spécialise. En outre, le fait qu’il n’ait pas de rang dans la compétence ne signifie pas qu’il est parfaitement ignorant. Tous les personnages ont une compréhension basique du monde et, selon l’univers dans lequel ils évoluent, ils auront l’équivalent du brevet des collèges. Un rang 2 équivaut à un niveau bac ou à avoir terminé son apprentissage, et un rang supérieur à des études universitaires. Au rang 5, le personnage est un prodige dans son domaine. Cette compétence convient à tous les univers.",
      en: "In the core of Genesys, we only have one knowledge skill. Appropriately enough, we call it Knowledge. Knowledge is a very broad skill that represents your character’s grasp of anything there is to know, from physics and biology, to quantum mechanics, to art history and philosophy. Not every character is going to be a math prodigy and a philosopher and a historian all in one, so it’s up to you to determine what kind of knowledge your character specializes in. Also, you should note that just because a character doesn’t have ranks in Knowledge doesn’t mean they are completely ignorant. We assume everyone has some basic knowledge of how the world works and, depending on the setting, probably has the equivalent of a primary school education. A couple of ranks in Knowledge may represent some sort of secondary school or apprenticeship, while more ranks may represent the equivalent of a college education. Five ranks may represent being a true prodigy in a specific field. You should use this skill in all settings.",
    },
    source: "core",
  },
  {
    id: "arcana",
    name: { fr: "Arcanes", en: "Arcana" },
    characteristic: "intellect",
    description: {
      fr: "Cette compétence représente l’aptitude à manipuler les énergies magiques, qu’elles découlent des forces fondamentales de la nature ou d’ailleurs. La magie permet de lancer des sorts, d’identifier les sources de magie dans le monde et de comprendre comment elle fonctionne. Cependant, la compétence Arcanes n’est pas utilisée pour les magies de sources divines, elles relèvent de la compétence Divin.",
      en: "The Arcana skill represents your ability to manipulate magical energies, whether they are the fundamental forces of nature or power drawn from an unnatural source. Magic is used to cast spells and identify sources of magic in the world. It also includes your general knowledge of magic and its function. The Arcana skill is not, however, used for magic derived from the gods or similar divine sources; that would be the Divine skill.",
    },
    source: "core",
  },
  {
    id: "divine",
    name: { fr: "Divin", en: "Divine" },
    characteristic: "willpower",
    description: {
      fr: "Cette magie divine est l’apanage des prêtres, des moines guerriers et de leurs semblables, capables d’invoquer ou de canaliser le pouvoir de leurs divinités pour réaliser des miracles. Pour ses pratiquants, il ne s’agit absolument pas de magie, mais les autres voient peu de différences entre les résultats incroyables des sorciers et ceux des prêtres.",
      en: "So-called “divine magic” is the ability of priests, holy warriors, and their like to produce miraculous effects by invoking or channeling the power of their deity or faith. For many practitioners, this is completely different from magic, but many others see little practical distinction between the alleged sources of the wondrous effects worked by mages and priests.",
    },
    source: "core",
  },
  {
    id: "primal",
    name: { fr: "Origines", en: "Primal" },
    characteristic: "cunning",
    description: {
      fr: "Cette compétence représente l’aptitude à puiser dans les énergies naturelles qui imprègnent la plupart des mondes. Souvent considérée comme primitive et sauvage, la magie des Origines est incroyablement puissante, car elle naît de la force vitale de l’environnement.",
      en: "The Primal skill represents the ability to tap into the natural energies that infuse most worlds. Often viewed as primitive and uncivilized, Primal magic still can be incredibly powerful, as it draws on the life-force of every living thing around you.",
    },
    source: "core",
  },
];
