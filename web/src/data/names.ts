import type {
  DeitySection,
  NameSection,
  RobotSection,
  SyllableSection,
} from "../utils/nameGenerator";

/**
 * The name generator's data: one section per type, fixed, the same in every
 * World (no data in DATA_DIR). Names are never translated. Adding a type means
 * adding a section here and nothing else.
 */

// prettier-ignore
const HUMAN_FIRST_F = [
  "Adèle", "Agathe", "Aliénor", "Alix", "Amandine", "Anaïs", "Anne", "Annette", "Ariane", "Aude",
  "Aurore", "Avelina", "Béatrice", "Bérénice", "Bertille", "Blanche", "Brigitte", "Camille", "Capucine", "Carole",
  "Cassandre", "Catherine", "Cécile", "Céleste", "Célestine", "Chantal", "Charlotte", "Chloé", "Claire", "Clarisse",
  "Clémence", "Clothilde", "Colette", "Constance", "Coralie", "Corinne", "Cunégonde", "Delphine", "Denise", "Diane",
  "Dominique", "Dorothée", "Édith", "Éléonore", "Élise", "Élodie", "Éloïse", "Émeline", "Emma", "Esmée",
  "Estelle", "Eugénie", "Eulalie", "Fanny", "Félicie", "Fleur", "Flore", "Florence", "Francine", "Gabrielle",
  "Geneviève", "Gersande", "Gisèle", "Gwendoline", "Hélène", "Héloïse", "Henriette", "Hermine", "Hortense", "Huguette",
  "Ingrid", "Irène", "Isabeau", "Isabelle", "Jacinthe", "Jacqueline", "Jeanne", "Joséphine", "Judith", "Julie",
  "Juliette", "Justine", "Laure", "Laurence", "Léa", "Léonie", "Léontine", "Liliane", "Lisbeth", "Louise",
  "Lucie", "Lucile", "Ludivine", "Lydie", "Madeleine", "Maëlle", "Manon", "Marceline", "Margaux", "Margot",
  "Marguerite", "Marianne", "Marie", "Marthe", "Mathilde", "Maud", "Mélanie", "Mélisande", "Mireille", "Monique",
  "Morgane", "Muriel", "Nadège", "Nathalie", "Nicole", "Ninon", "Noémie", "Odette", "Odile", "Olympe",
  "Ophélie", "Pascaline", "Pauline", "Perrine", "Philippine", "Priscille", "Prudence", "Raphaëlle", "Rébecca", "Régine",
  "Renée", "Rosalie", "Rose", "Roxane", "Sabine", "Salomé", "Sandrine", "Séraphine", "Sibylle", "Sidonie",
  "Simone", "Solange", "Sophie", "Stéphanie", "Suzanne", "Sylvie", "Thérèse", "Valentine", "Valérie", "Véronique",
  "Victoire", "Violette", "Virginie", "Viviane", "Yolande", "Yvette", "Yvonne", "Zélie", "Zoé", "Zénaïde",
];

// prettier-ignore
const HUMAN_FIRST_M = [
  "Adalbert", "Adrien", "Aimery", "Alain", "Alaric", "Albert", "Alexandre", "Alphonse", "Ambroise", "André",
  "Anselme", "Antoine", "Armand", "Arnaud", "Arthur", "Aubin", "Auguste", "Aurélien", "Baptiste", "Barnabé",
  "Barthélemy", "Basile", "Bastien", "Baudouin", "Benoît", "Bernard", "Bertrand", "Blaise", "Boniface", "Brice",
  "Bruno", "Cédric", "Célestin", "César", "Charles", "Christophe", "Clément", "Clovis", "Colin", "Constant",
  "Corentin", "Cyprien", "Cyrille", "Damien", "Daniel", "David", "Denis", "Didier", "Dominique", "Édouard",
  "Élie", "Émile", "Emmanuel", "Éric", "Ernest", "Étienne", "Eudes", "Eugène", "Évrard", "Fabien",
  "Félix", "Ferdinand", "Firmin", "Florent", "Foulques", "François", "Frédéric", "Gabriel", "Gaspard", "Gaston",
  "Gautier", "Geoffroy", "Georges", "Gérard", "Germain", "Gilbert", "Gilles", "Godefroy", "Gontran", "Grégoire",
  "Guillaume", "Gustave", "Guy", "Hector", "Henri", "Hercule", "Hilaire", "Honoré", "Hubert", "Hugues",
  "Hugo", "Isidore", "Jacques", "Jean", "Jérémie", "Jérôme", "Joseph", "Jules", "Julien", "Justin",
  "Lambert", "Laurent", "Léandre", "Léon", "Léopold", "Lionel", "Loïc", "Lothaire", "Louis", "Luc",
  "Lucien", "Ludovic", "Marc", "Marcel", "Martin", "Mathieu", "Matthias", "Maurice", "Maxime", "Médéric",
  "Michel", "Modeste", "Nestor", "Nicolas", "Noël", "Octave", "Odilon", "Olivier", "Oscar", "Otton",
  "Pascal", "Patrice", "Paul", "Philibert", "Philippe", "Pierre", "Prosper", "Quentin", "Raoul", "Raymond",
  "Rémi", "Renaud", "René", "Richard", "Robert", "Rodolphe", "Roger", "Roland", "Romain", "Samuel",
  "Sébastien", "Serge", "Séverin", "Siméon", "Stanislas", "Sylvain", "Tancrède", "Théodore", "Théophile", "Thibaut",
  "Thierry", "Thomas", "Tristan", "Ulysse", "Urbain", "Valentin", "Valère", "Victor", "Vincent", "Xavier", "Yann", "Yves",
];

// prettier-ignore
const HUMAN_LAST = [
  "Achard", "Aubert", "Barbier", "Baron", "Bastide", "Beaufort", "Bellamy", "Benoit", "Berger", "Bernard",
  "Bertin", "Blanchard", "Boisseau", "Bonnet", "Bouchard", "Boulanger", "Bourgeois", "Brassard", "Brun", "Caron",
  "Carpentier", "Chabot", "Chapelier", "Charpentier", "Chastain", "Chevalier", "Clément", "Colbert", "Collet", "Cordier",
  "Cormier", "Cottin", "Courtois", "Dauphin", "Delacroix", "Delmas", "Denis", "Deschamps", "Desjardins", "Dubois",
  "Dufour", "Dumont", "Dupont", "Durand", "Duval", "Étienne", "Fabre", "Faure", "Fontaine", "Fournier",
  "Gagnon", "Garnier", "Gaudin", "Gauthier", "Gérard", "Giraud", "Girard", "Gosselin", "Guérin", "Guillot",
  "Hamel", "Hébert", "Henry", "Hubert", "Jacob", "Jacquet", "Joly", "Jourdain", "Lacroix", "Lafleur",
  "Lambert", "Lamy", "Langlois", "Laurent", "Lebrun", "Leclerc", "Lefèvre", "Legrand", "Lemaire", "Lemoine",
  "Leroux", "Leroy", "Lesage", "Lévesque", "Lombard", "Maillard", "Marchand", "Marais", "Marie", "Martin",
  "Mathieu", "Mercier", "Meunier", "Michaud", "Moreau", "Morel", "Morin", "Moulin", "Noël", "Olivier",
  "Pasquier", "Pelletier", "Perrault", "Perrin", "Petit", "Philippe", "Picard", "Pichon", "Poirier", "Pons",
  "Prévost", "Rault", "Renard", "Renaud", "Richard", "Rivière", "Robert", "Robin", "Roche", "Rochefort",
  "Rousseau", "Roussel", "Roux", "Roy", "Royer", "Sabatier", "Sauvage", "Schmitt", "Sénéchal", "Simon",
  "Tessier", "Thibault", "Tixier", "Tournier", "Tremblay", "Vacher", "Vallée", "Vasseur", "Vaillant", "Verdier",
  "Vidal", "Vigneron", "Villeneuve", "Vincent", "Weber", "Aubry", "Brière", "Caillaud", "Delorme", "Lenoir",
  "Montagne", "Pagnol", "Rivard", "Tanguy", "Brochard", "Gaillard", "Lemercier", "Forestier", "Clairmont", "Hautecloque",
];

// prettier-ignore
const DWARF_FIRST_F = [
  "Agna", "Astrid", "Brynja", "Dagny", "Disa", "Edda", "Eira", "Frida", "Gerda", "Gudrun",
  "Gunnhild", "Halla", "Helga", "Hilda", "Hrefna", "Ingrid", "Jorunn", "Katla", "Kára", "Magna",
  "Nanna", "Ragna", "Ranveig", "Runa", "Sigrun", "Sif", "Solveig", "Svana", "Thora", "Torhild",
  "Ulfhild", "Vigdis", "Yrsa", "Aldis", "Borghild", "Eldrid", "Frigga", "Hjordis", "Mjoll", "Ylva",
  "Orla", "Brunhild",
];

// prettier-ignore
const DWARF_FIRST_M = [
  "Alrik", "Balin", "Bardur", "Bjorn", "Borin", "Brokk", "Dain", "Dorin", "Durgan", "Eitri",
  "Falgrim", "Farin", "Flint", "Fundin", "Gimrik", "Gloin", "Grimnir", "Gundar", "Harbek", "Hrolf",
  "Ivar", "Kazrik", "Kildrin", "Magnus", "Nori", "Ori", "Orsik", "Rurik", "Storn", "Thorin",
  "Thrain", "Thorgrim", "Ulfgar", "Vondal", "Baern", "Brottor", "Dolgrin", "Gardain", "Morgran", "Oskar",
  "Rangrim", "Torgar",
];

// prettier-ignore
const DWARF_LAST = [
  "Brisefer", "Forgeroc", "Barbe-de-Fer", "Poing-d'Acier", "Cœur-de-Pierre", "Marteau-Lourd", "Bouclier-d'Or", "Hache-Rouge", "Mine-Profonde", "Enclume-Noire",
  "Pic-d'Argent", "Bras-de-Fer", "Roc-Sombre", "Veine-d'Or", "Front-de-Granit", "Cuivre-Ardent", "Tonneau-Plein", "Barbe-de-Givre", "Ciseau-Sûr", "Gorge-Profonde",
  "Mont-Gris", "Souffle-de-Forge", "Casse-Roc", "Pioche-Vive", "Ventre-Rond", "Main-de-Fer", "Lame-Claire", "Fonderoc", "Casque-d'Étain", "Foyer-Ardent",
  "Tunnel-Long", "Étoile-de-Fer", "Pas-Lourd", "Bière-Noire", "Gemme-Pure", "Galerie-Haute", "Sabot-de-Pierre", "Forge-Froide", "Rempart-Gris", "Écu-Brisé",
];

// prettier-ignore
const PET = [
  "Pistache", "Croc", "Noisette", "Biscotte", "Moka", "Réglisse", "Caramel", "Praline", "Cannelle", "Mirabelle",
  "Truffe", "Pomme", "Poivre", "Safran", "Muscade", "Charbon", "Flocon", "Tonnerre", "Fumée", "Cendre",
  "Rubis", "Opale", "Ambre", "Perle", "Jade", "Plume", "Griffe", "Moustache", "Patte-de-Velours", "Gribouille",
  "Boulette", "Pépin", "Biscuit", "Brioche", "Churros", "Gaufre", "Bouchon", "Galopin", "Fripon", "Coquin",
  "Filou", "Rascal", "Bandit", "Pirate", "Zéphyr", "Tempête", "Éclair", "Orage", "Ombre", "Lune",
  "Étoile", "Comète", "Sorbet", "Pralin", "Bourru", "Grognon", "Tigrou", "Mistigri", "Pantoufle", "Sacha",
  "Kiwi", "Olive",
];

// prettier-ignore
const ELF = {
  kind: "syllable",
  prefixes: [
    "Ael", "Ala", "Ari", "Cal", "Cele", "Eli", "Elen", "Eri", "Fae",
    "Gal", "Ila", "Ithi", "Lae", "Leg", "Lor", "Mae", "Mira", "Nae", "Nim",
    "Syl", "Tha", "Tyr", "Vae", "Yla",
  ],
  middles: ["a", "ë", "i", "ï", "é", "ri", "lo", "na", "dri", "las", "ndë", "ra"],
  endings: {
    F: ["wen", "ïel", "ia", "ariel", "essë", "ielle", "ira", "ael", "ë", "iel"],
    M: ["dor", "ion", "ril", "drim", "ëas", "ael", "ior", "ar", "ondë", "is"],
  },
  tails: [],
  tailChance: 0,
  blocklist: ["Legaia", "Elenis", "Nimaris", "Thanais", "Eliris", "Tyrionis"],
} as const satisfies SyllableSection;

const DEMON = {
  kind: "syllable",
  prefixes: [
    "Az",
    "Bel",
    "Mal",
    "Vor",
    "Zar",
    "Kra",
    "Gor",
    "Dra",
    "Mor",
    "Xar",
    "Thar",
    "Ur",
    "Vex",
    "Zul",
    "Grim",
    "Bal",
    "Naz",
    "Skar",
    "Rag",
    "Hax",
  ],
  middles: ["a", "o", "u", "ra", "gha", "zho", "kra", "th", ""],
  endings: {
    F: ["zhia", "kara", "xith", "lyth", "zel", "thra", "nyx", "mara"],
    M: ["rak", "zhor", "gul", "thos", "krag", "dron", "bul", "mord"],
  },
  tails: ["thul", "gor", "zak", "nul", "drak", "mog"],
  tailChance: 0.4,
  blocklist: [],
} as const satisfies SyllableSection;

const ANGEL = {
  kind: "syllable",
  prefixes: [
    "Seraph",
    "Cheru",
    "Uri",
    "Raph",
    "Gabr",
    "Mich",
    "Zadk",
    "Amit",
    "Han",
    "Jophi",
    "Sam",
    "Rag",
    "Remi",
    "Cass",
    "Lumi",
    "Ana",
    "Hael",
    "Ithu",
    "Zeph",
    "Aur",
  ],
  middles: [""],
  endings: {
    F: ["iel", "ael", "ielle", "ia", "ïa", "aëlle"],
    M: ["iel", "ael", "on", "ion", "ias", "ôn"],
  },
  tails: [],
  tailChance: 0,
  blocklist: [],
} as const satisfies SyllableSection;

const DEITY = {
  kind: "deity",
  first: {
    F: [
      "Vaëra",
      "Ilyssa",
      "Nerys",
      "Solenne",
      "Mirael",
      "Thalassa",
      "Auréa",
      "Ysolde",
      "Kaelith",
      "Oriane",
      "Séléné",
      "Néréa",
      "Lunaris",
      "Elvira",
      "Zéphyrine",
      "Ashara",
      "Morwen",
      "Ishtal",
      "Calyra",
      "Hespéra",
    ],
    M: [
      "Khoros",
      "Aldaron",
      "Vorgath",
      "Solarion",
      "Thandor",
      "Zéphyros",
      "Maëlis",
      "Orcus",
      "Baldur",
      "Kaelos",
      "Draegor",
      "Helion",
      "Morvak",
      "Tyrandel",
      "Ashkaar",
      "Ouranos",
      "Belenor",
      "Ysmir",
      "Cornelion",
      "Garrath",
    ],
  },
  epithets: [
    { fr: "des Tempêtes", en: "of the Storms" },
    { fr: "de l'Aube", en: "of the Dawn" },
    { fr: "du Crépuscule", en: "of the Dusk" },
    { fr: "des Profondeurs", en: "of the Deep" },
    { fr: "de la Moisson", en: "of the Harvest" },
    { fr: "des Cendres", en: "of the Ashes" },
    { fr: "du Feu Sacré", en: "of the Sacred Flame" },
    { fr: "de la Nuit", en: "of the Night" },
    { fr: "des Marées", en: "of the Tides" },
    { fr: "de la Forge", en: "of the Forge" },
    { fr: "des Sept Vents", en: "of the Seven Winds" },
    { fr: "du Silence", en: "of Silence" },
    { fr: "de la Chasse", en: "of the Hunt" },
    { fr: "des Morts", en: "of the Dead" },
    { fr: "de la Lune Pâle", en: "of the Pale Moon" },
    { fr: "des Étoiles", en: "of the Stars" },
    { fr: "du Grand Hiver", en: "of the Long Winter" },
    { fr: "des Récoltes", en: "of the Reaping" },
    { fr: "de la Guerre", en: "of War" },
    { fr: "des Sources", en: "of the Springs" },
  ],
} as const satisfies DeitySection;

const ROBOT = {
  kind: "robot",
  series: [
    "KX",
    "RZ",
    "TQ",
    "MB",
    "ZN",
    "VX",
    "DR",
    "QT",
    "HX",
    "AZ",
    "UN",
    "GR",
  ],
  unit: "Unité",
  maxNumber: 99,
  nicknames: [
    "Rouille",
    "Boulon",
    "Étincelle",
    "Cliquetis",
    "Vis",
    "Grincheux",
    "Bobine",
    "Piston",
    "Ressort",
    "Câble",
    "Fusible",
    "Turbine",
    "Soudure",
    "Engrenage",
    "Dynamo",
    "Pixel",
  ],
  nicknameChance: 0.4,
} as const satisfies RobotSection;

export const NAME_TYPES = {
  human: {
    kind: "person",
    first: { F: HUMAN_FIRST_F, M: HUMAN_FIRST_M },
    last: HUMAN_LAST,
  },
  elf: ELF,
  dwarf: {
    kind: "person",
    first: { F: DWARF_FIRST_F, M: DWARF_FIRST_M },
    last: DWARF_LAST,
  },
  demon: DEMON,
  angel: ANGEL,
  deity: DEITY,
  robot: ROBOT,
  pet: { kind: "single", names: PET },
} as const satisfies Record<string, NameSection>;

export type NameTypeId = keyof typeof NAME_TYPES;
