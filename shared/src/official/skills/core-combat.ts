import type { OfficialSkill } from "../types.ts";

/** Core Rulebook combat Skills (pp. 67-69 of the English edition). */
export const CORE_COMBAT_SKILLS: readonly OfficialSkill[] = [
  {
    id: "brawl",
    name: { fr: "Pugilat", en: "Brawl" },
    characteristic: "brawn",
    description: {
      fr: "Cette compétence sert à combattre un ennemi qui se trouve juste en face du personnage, éloigné au maximum de la longueur d’un bras, elle est utilisée quand le personnage combat sans arme. Les arts martiaux, la lutte et toutes les formes de combat à mains nues relèvent de la compétence Pugilat. Cette compétence convient à tous les univers.",
      en: "The Brawl skill is what your character uses to fight anyone who’s right in front of them, rather than beyond arm’s reach, when your character is fighting without any weapons. Martial arts, wrestling, and unarmed combat are all covered by this skill. You should use this skill in all settings.",
    },
    source: "core",
  },
  {
    id: "melee",
    name: { fr: "Corps à corps", en: "Melee" },
    characteristic: "brawn",
    description: {
      fr: "Cette compétence sert à combattre un ennemi qui se trouve juste en face du personnage, éloigné au maximum de la longueur d’un bras, elle est utilisée quand le personnage combat en utilisant une arme. Cette compétence, dans sa définition la plus large, comprend l’utilisation de n’importe quelle arme de contact ou de Corps à corps. Cette compétence, et non ses subdivisions, doit être utilisée dans les univers steampunk, guerre uchronique, monde contemporain, science-fiction ou space opera, et dans tout univers où les combats se livrent à l’arme à feu.",
      en: "The Melee skill is what your character uses to fight anyone who’s right in front of them, rather than beyond arm’s reach, when using a weapon. This skill, in its broadest interpretation, covers any sort of hand or melee weapon. You should use this skill (instead of one of its subskills) in the steampunk, weird war, modern day, science fiction, and space opera settings (or in any setting where most fighting is done with firearms).",
    },
    source: "core",
  },
  {
    id: "melee-light",
    name: { fr: "Corps à corps (armes légères)", en: "Melee (Light)" },
    characteristic: "brawn",
    description: {
      fr: "Dans les univers où se produisent souvent des combats rapprochés, le personnage utilise la compétence Corps à corps (armes légères) quand il manie une arme à une main, comme certaines épées, les couteaux, les gourdins et autres armes du même genre. Cette compétence doit être utilisée dans les univers fantasy.",
      en: "In settings with an emphasis on fighting hand-to-hand, the Melee (Light) skill is what your character uses to fight with pretty much any close combat weapon they can wield in one hand. This includes swords, knives, maces, clubs, and countless similar weapons. You should use this skill in the fantasy setting.",
    },
    source: "core",
  },
  {
    id: "melee-heavy",
    name: { fr: "Corps à corps (armes lourdes)", en: "Melee (Heavy)" },
    characteristic: "brawn",
    description: {
      fr: "Dans les univers où se produisent souvent des combats rapprochés, un personnage utilise la compétence Corps à corps (armes lourdes) quand il manie une arme à deux mains, comme certaines épées, les marteaux de guerre, les fléaux d’arme, les hallebardes et autres armes du même genre. Cette compétence doit être utilisée dans les univers fantasy.",
      en: "In settings with an emphasis on fighting hand-to-hand, the Melee (Heavy) skill is what your character uses to fight with large, heavy weapons that take both hands to swing properly. This includes mauls, greatswords, flails, halberds, and countless similar weapons. You should use this skill in the fantasy setting.",
    },
    source: "core",
  },
  {
    id: "ranged",
    name: { fr: "Distance", en: "Ranged" },
    characteristic: "agility",
    description: {
      fr: "Alors que le Corps à corps est utile si l’adversaire se tient juste devant le personnage, Distance sert à combattre ceux qui se trouvent plus loin que la longueur de son bras. Le personnage utilise cette compétence quand il manie n’importe quelle arme à Distance, qu’il s’agisse d’un arc ou d’un canon à particules ; il utilise également cette compétence pour lancer un projectile. Cette compétence, et non ses subdivisions, doit être utilisée dans les univers fantasy, et dans tout univers où la plupart des combats se livrent à distance.",
      en: "While the Melee skill is what your character uses to fight anyone who’s right in front of them, the Ranged skill is what your character uses to fight everyone else. Your character uses this skill to fight with any sort of ranged weapon, from bows and arrows to particle beam cannons. They’re also going to use this skill if they want to throw things at someone. You should use this skill (instead of one of its subskills) in the fantasy setting (or any setting where most fighting is done beyond arm’s reach).",
    },
    source: "core",
  },
  {
    id: "ranged-light",
    name: { fr: "Distance (armes légères)", en: "Ranged (Light)" },
    characteristic: "agility",
    description: {
      fr: "Dans les univers où les combats se règlent souvent à l’arme à feu, la compétence Distance (armes légères) sera réservée aux moments où le personnage utilise une seule main pour manier son arme : tirer au pistolet, lancer un couteau ou une grenade. Cette compétence doit être utilisée dans les univers steampunk, guerre uchronique, monde contemporain, science-fiction ou space opera.",
      en: "In settings where your characters do most of their fighting with firearms, your character uses Ranged (Light) to shoot pistols, throw knives, and toss grenades at their opponents. This skill covers pretty much every light ranged weapon designed to be fired (or thrown) from one hand. You should use this skill in the steampunk, weird war, modern day, science fiction, and space opera settings.",
    },
    source: "core",
  },
  {
    id: "ranged-heavy",
    name: { fr: "Distance (armes lourdes)", en: "Ranged (Heavy)" },
    characteristic: "agility",
    description: {
      fr: "Dans les univers où les combats se règlent souvent à l’arme à feu, la compétence Distance (armes lourdes) sera réservée aux moments où le personnage utilise deux mains pour tirer au fusil « classique », d’assaut, à canon scié, laser ou quand il manie toute autre arme du même genre, mais qu’il peut utiliser seul, sans la poser sur un trépied. Cette compétence doit être utilisée dans les univers steampunk, guerre uchronique, monde contemporain, science-fiction ou space opera.",
      en: "In those same firearm-focused settings, your character uses Ranged (Heavy) to shoot rifles, shotguns, assault rifles, laser rifles, and similar weapons. This skill covers pretty much every heavy ranged weapon designed to be fired while carried in two hands, but not large enough that it requires multiple people or a tripod to use. You should use this skill in the steampunk, weird war, modern day, science fiction, and space opera settings.",
    },
    source: "core",
  },
  {
    id: "gunnery",
    name: { fr: "Artillerie", en: "Gunnery" },
    characteristic: "agility",
    description: {
      fr: "Le personnage comptera sur cette dernière sous-compétence pour utiliser des mitrailleuses, des canons à plasma, des lance-grenades, des lance-missiles et toute autre arme suffisamment encombrante et lourde pour nécessiter un trépied ou plusieurs personnes pour la manier, mais aussi pour tirer avec une arme montée sur un véhicule. Cette compétence doit être utilisée dans les univers steampunk, guerre uchronique, monde contemporain, science-fiction ou space opera.",
      en: "Your character uses Gunnery, the third of the Ranged sub-skills, to fire machine guns, plasma cannons, heavy railguns, missile launchers, grenade launchers, and pretty much any other weapon large enough that you need a tripod or team of people to use it. Your character also uses it to fire weapons mounted on vehicles. You should use this skill in the steampunk, weird war, modern day, science fiction, and space opera settings.",
    },
    source: "core",
  },
];
