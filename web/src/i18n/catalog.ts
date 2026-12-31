import {
  ERROR_CODES,
  type AdversaryType,
  type NpcCharacteristics,
  type NpcRange,
  type OfficialBook,
  isErrorCode,
  type ErrorCode,
  type ParamValue,
  type TalentActivation,
} from "@dm-display/shared";
import type { CombatantColor } from "../utils/combatState";
import { CRIT_STEP } from "../utils/criticalInjuries";
import type { PlayerError } from "../hooks/useYoutubePlayer";
import type { Language } from "../utils/language";
import type { Page } from "../utils/pages";

type ParamName = (typeof ERROR_CODES)[ErrorCode][number];
type ParamsOf<C extends ErrorCode> = Readonly<
  Record<(typeof ERROR_CODES)[C][number], string>
>;

/** One message per error code, so a catalog missing a code fails `typecheck`. */
export type ErrorMessages = {
  readonly [C in ErrorCode]: (params: ParamsOf<C>) => string;
};

/** "1 combattant", "3 combattants": the noun agrees with the Language's plural rules. */
const counter = (language: Language) => {
  const rules = new Intl.PluralRules(language);
  return (n: number, one: string, other: string) =>
    `${n} ${rules.select(n) === "one" ? one : other}`;
};
const frCount = counter("fr");
const enCount = counter("en");

/**
 * The interface catalog (ADR 0003): every visible string of the web app.
 * `en` is typed from `fr`, so both must hold the same keys.
 */
export const fr = {
  unknownError: (code: string) => `Erreur inconnue (${code})`,
  /** The badge of Custom content: talents and Rules. */
  custom: "Maison",
  shell: {
    appTitle: "Écran du MJ",
    pages: "Pages",
    shortcut: (key: number) => `Raccourci : ${key}`,
    language: "Langue",
    languageTitle: "Langue de l’écran (raccourci : L)",
    world: "Monde",
    allWorlds: "Tous les mondes",
    allWorldsGlobal: "Tous les mondes (global)",
    rules: "Règles",
    rulesTitle: "Raccourci : R",
    refresh: "Actualiser",
    themeToLight: "Thème clair",
    themeToDark: "Thème sombre",
    themeTitle: (label: string) => `${label} (raccourci : T)`,
  },
  pages: {
    scenario: "Scénario",
    combat: "Combat",
    npcs: "PNJ",
    talents: "Talents",
    images: "Illustrations",
  } satisfies Record<Page, string>,
  filterBar: {
    clear: "Effacer",
  },
  scenario: {
    toc: "Sommaire",
    pickWorld: "Choisissez un monde pour afficher son scénario.",
    noScenario: "Aucun scenario.md dans ce monde.",
    loading: "Chargement du scénario…",
    edit: "Modifier le scénario",
    editorTitle: (world: string) => `Scénario · ${world}`,
    dirty: "Non enregistré",
    textLabel: "Texte du scénario (Markdown)",
    saved: (world: string) => `Scénario de ${world} enregistré.`,
    unavailable: (error: string) => `Scénario indisponible : ${error}`,
    references: {
      title: "Références",
      npcs: "PNJ",
      illustrations: "Illustrations",
      zoomOf: (title: string) => `Agrandir ${title}`,
      toggle: "Références",
      close: "Fermer les références",
      mention: "↑ mention",
      mentionOf: (name: string) => `Aller à la mention de ${name}`,
    },
  },
  illustrations: {
    unavailable: (error: string) => `Illustrations indisponibles : ${error}`,
    categoryFilter: "Catégorie",
    all: "Tout",
    categories: {
      map: "Cartes",
      place: "Lieux",
      npc: "PNJ",
      lore: "Univers",
      handout: "Aides de jeu",
    },
    category: {
      map: "Carte",
      place: "Lieu",
      npc: "PNJ",
      lore: "Univers",
      handout: "Aide de jeu",
    },
    commonScope: "Commun",
    count: (n: number) => frCount(n, "illustration", "illustrations"),
    emptyWorld: "Aucune illustration dans ce monde.",
    emptyAll: "Aucune illustration.",
    emptyCategory: "Aucune illustration dans cette catégorie.",
    showLarge: "Montrer en grand",
    zoomView: "Vue agrandie",
  },
  illustrationEditor: {
    editOf: (title: string) => `Modifier ${title}`,
    newIllustration: "+ Nouvelle illustration",
    title: "Modifier l’illustration",
    titleNew: "Nouvelle illustration",
    image: "Image",
    drop: "Glissez une image ici",
    replace: "Remplacer",
    hint: "Glissez une image sur le cadre ou cliquez dessus pour en choisir une (PNG, JPEG, WebP, GIF ou AVIF, 20 Mo au plus). Survolez pour la remplacer.",
    titleFr: "Titre en français (obligatoire)",
    titleEn: "Titre en anglais",
    titleRequired: "Indiquez au moins le titre en français.",
    category: "Catégorie",
    common: "Commun (tous les mondes)",
    moved: (scope: string) => `L’illustration ira dans ${scope}.`,
    store:
      "L’image est enregistrée dans images/illustrations/ du monde choisi (ou de Commun), ses informations dans son illustrations.json.",
    saved: (title: string) => `Illustration « ${title} » enregistrée.`,
    confirmDelete: (n: number) =>
      n
        ? `Supprimer cette illustration ? Les scénarios y renvoient ${n} fois.`
        : "Supprimer cette illustration ?",
    deleted: (title: string) => `Illustration « ${title} » supprimée.`,
  },
  load: {
    httpError: (status: ParamValue) => `Échec du chargement (HTTP ${status})`,
    invalidResponse: "Réponse invalide du serveur",
    unreachable: "Serveur injoignable",
  },
  dataDir: {
    loading: "Chargement des données…",
    noWorlds:
      "Aucun monde trouvé dans DATA_DIR. Ajoutez un dossier de monde puis cliquez sur Actualiser.",
    checkAndRefresh: "Vérifiez DATA_DIR puis cliquez sur Actualiser.",
  },
  warnings: {
    title: "Avertissements",
    buttonTitle: "Problèmes trouvés dans les fichiers de données",
    summary: (warnings: number, files: number) =>
      `${frCount(warnings, "avertissement", "avertissements")} dans ${frCount(files, "fichier", "fichiers")}`,
    close: "Fermer les avertissements",
  },
  names: {
    title: "Noms",
    buttonTitle: "Raccourci : N",
    dialog: "Générateur de noms",
    type: "Type",
    gender: "Genre",
    genderAll: "Tous",
    generate: "Générer",
    close: "Fermer les noms",
    copied: "Copié",
    copyFailed: "Copie impossible",
    types: {
      human: "Humain",
      elf: "Elfe",
      dwarf: "Nain",
      demon: "Démon",
      angel: "Ange",
      deity: "Divinité",
      robot: "Robot",
      pet: "Animal",
    },
  },
  translations: {
    title: "Traductions",
    buttonTitle: "Couverture des traductions anglaises",
    subtitle: "Champs sans anglais, avec leur texte français",
    coverage: "Couverture par ressource",
    everything: "Tout",
    allTranslated: "Tout est traduit pour cette ressource.",
    unavailable: (error: string) => `Traductions indisponibles : ${error}`,
    close: "Fermer les traductions",
  },
  counter: {
    decrease: (label: string) => `${label} : diminuer`,
    increase: (label: string) => `${label} : augmenter`,
  },
  refresh: {
    done: "Données rechargées",
    failed: "Échec du rechargement",
  },
  rules: {
    states: "États",
    qualities: "Qualités",
    skills: "Compétences",
    criticalInjuries: "Blessures critiques",
    unavailable: (error: string) => `Règles indisponibles : ${error}`,
    empty:
      "Aucune règle trouvée dans DATA_DIR/common/rules. Ajoutez states.json ou qualities.json puis cliquez sur Actualiser.",
    close: "Fermer les règles",
    search: "Rechercher des règles",
    searchPlaceholder: "Rechercher par nom ou description…",
    filterByType: "Type de règle",
    /** The singular tag on each entry. */
    tag: { states: "État", qualities: "Qualité", skills: "Compétence" },
    count: {
      states: (n: number) => frCount(n, "état", "états"),
      qualities: (n: number) => frCount(n, "qualité", "qualités"),
      skills: (n: number) => frCount(n, "compétence", "compétences"),
      criticalInjuries: (n: number) =>
        frCount(n, "blessure critique", "blessures critiques"),
    },
    crit: {
      hint: `d100 + ${CRIT_STEP} par critique déjà subie`,
      roll: "Jet",
      result: "Résultat",
      severity: "Gravité",
      table: "Table des blessures critiques",
      rollInput: "Jet d100",
      suffered: "Critiques déjà subies",
      sufferedMore: "Une critique de plus",
      sufferedLess: "Une critique de moins",
      lookup: (total: number) => `Total ${total}`,
      none: "—",
    },
    noMatch: "Aucune règle ne correspond au filtre.",
    closeRule: "Fermer la règle",
    goTo: "Ouvrir dans les règles",
  },
  markdownField: {
    toolbar: "Mise en forme",
    bold: "Gras",
    italic: "Italique",
    boldTitle: "Gras (Ctrl+B)",
    italicTitle: "Italique (Ctrl+I)",
    boldPlaceholder: "texte en gras",
    italicPlaceholder: "texte en italique",
    link: "Lien vers une règle",
    linkTitle:
      "Insérer un lien vers un état, une qualité ou un talent (Ctrl+K)",
    search: "Chercher un état, une qualité, un talent…",
    close: "Fermer",
    filterByType: "Type de lien",
    all: "Tout",
    noResult: "Aucune règle ne correspond.",
    hint: "Entrée insère le premier résultat. Sélectionnez des mots avant d’ouvrir pour en faire le texte du lien.",
    hintSelection: (text: string) => `Le lien portera le texte « ${text} ».`,
    talents: { segment: "Talents", tag: "Talent" },
    npcs: { segment: "PNJ", tag: "PNJ" },
    illustrations: { segment: "Illustrations", tag: "Illustration" },
    notFound: (n: number) =>
      frCount(n, "référence introuvable", "références introuvables"),
    document: {
      lineType: "Type de ligne",
      p: "Texte",
      h1: "Titre",
      h2: "Section",
      h3: "Sous-section",
      li: "Puce",
      quote: "Citation à lire",
      bulletList: "Liste à puces",
      quoteButton: "Citation à lire aux joueurs",
      tableButton: "Insérer un tableau",
      table: "Tableau",
      act: "Acte",
      ref: "Référence",
      actHint: "Déclencheur · Indices · Transition",
      blocks: "Blocs",
      noBlock: "Aucun bloc ne correspond.",
      link: "Référence",
      linkTitle:
        "Insérer un PNJ, une illustration ou une règle (Ctrl+K, ou tapez [[ ou @)",
      search: "Chercher un PNJ, une illustration, une règle…",
      pickerHint:
        "Entrée insère le premier résultat. Un PNJ ou une illustration s’affiche avec son nom ; sélectionnez des mots avant d’ouvrir pour un autre texte.",
      hint: "/ en début de ligne : blocs · [[ ou @ : références · Entrée continue une liste, deux fois la termine · Ctrl+B, Ctrl+I, Ctrl+K",
      tableBlock:
        "| Colonne 1 | Colonne 2 | Colonne 3 |\n| --- | --- | --- |\n|  |  |  |\n|  |  |  |",
      actBlock: (numeral: string) =>
        `### Acte ${numeral} — Titre\n\n- **Déclencheur** : \n- **Indices / Pistes** : \n- **Transition** : `,
    },
  },
  editor: {
    save: "Enregistrer",
    cancel: "Annuler",
    close: "Fermer",
    conflict: "Le fichier a changé depuis l’ouverture de l’éditeur.",
    conflictSave:
      "Recharger affiche la version du fichier et abandonne la vôtre. Écraser enregistre la vôtre à sa place.",
    conflictDelete:
      "Recharger affiche la version du fichier et abandonne vos modifications. Supprimer quand même efface aussi ces changements.",
    reload: "Recharger",
    overwrite: "Écraser",
    deleteAnyway: "Supprimer quand même",
    delete: "Supprimer",
    deleteKeep: "Garder",
    deleteForGood: "Supprimer définitivement",
    deleteFinal: "Cette action ne peut pas être annulée.",
    discardQuestion: "Abandonner les modifications ?",
    discard: "Abandonner",
    keepEditing: "Continuer",
    unsavedWorld:
      "Enregistrez ou abandonnez vos modifications avant de changer de monde.",
  },
  npcEditor: {
    newNpc: "+ Nouveau PNJ",
    edit: "Modifier",
    duplicate: "Dupliquer",
    titleNew: "Nouveau PNJ",
    title: "Modifier le PNJ",
    nameFr: "Nom (français, obligatoire)",
    nameEn: "Nom (anglais)",
    nameRequired: "Indiquez le nom du PNJ.",
    portrait: "Portrait",
    portraitDrop: "Glissez une image ici",
    portraitReplace: "Remplacer",
    portraitRemove: "Retirer",
    portraitHint:
      "Glissez une image ou cliquez pour en choisir une (PNG, JPEG, WebP, GIF ou AVIF, 20 Mo au plus) ; survolez pour la remplacer ou la retirer. Elle est enregistrée dans images/pnj/ du monde. Sans image, la fiche affiche les initiales.",
    type: "Type",
    file: (path: string) => `Fichier : ${path}`,
    moved: (world: string, from: string, refs: number) =>
      `Le PNJ ira dans ${world}.` +
      (refs
        ? ` Le scénario de ${from} y renvoie ${refs} fois ; ${refs > 1 ? "ces liens ne mèneront" : "ce lien ne mènera"} plus nulle part.`
        : ""),
    characteristics: "Caractéristiques",
    derived: "Valeurs dérivées",
    soak: "Encaissement",
    woundThreshold: "Seuil de blessures",
    strainThreshold: "Seuil de stress",
    melee: "Défense contact",
    ranged: "Défense distance",
    skills: "Compétences",
    skill: "Compétence",
    rank: "Rang",
    addSkill: "+ Compétence",
    minionRank:
      "Sbires : la compétence est celle du groupe, laissez le rang vide.",
    talents: "Talents",
    talent: "Talent",
    addTalent: "+ Talent",
    noteFr: "Note (français)",
    noteEn: "Note (anglais)",
    noteHint: "Sans note, la fiche affiche la description du talent.",
    // A field as a refused save names it, when no label stands for both.
    fieldName: "Nom",
    fieldNote: "Note",
    fieldEffect: "Effet",
    addAbility: "+ Capacité",
    rowNameFr: "Nom (français)",
    rowNameEn: "Nom (anglais)",
    effectFr: "Effet (français)",
    effectEn: "Effet (anglais)",
    addWeapon: "+ Arme",
    damage: "Dégâts",
    critical: "Critique",
    range: "Portée",
    qualities: "Qualités :",
    quality: "Qualité",
    rating: "Valeur",
    addQuality: "+ Qualité",
    addItem: "+ Objet",
    itemFr: "Objet (français)",
    itemEn: "Objet (anglais)",
    notesFr: "Notes du MJ (français)",
    notesEn: "Notes du MJ (anglais)",
    remove: (what: string) => `Retirer : ${what}`,
    none: "—",
    saved: (name: string) => `PNJ « ${name} » enregistré.`,
    confirmDelete: (combatants: number, citations: number) =>
      "Supprimer ce PNJ ?" +
      (combatants
        ? ` ${combatants} combattant${combatants > 1 ? "s" : ""} en jeu ${combatants > 1 ? "seront retirés" : "sera retiré"}.`
        : "") +
      (citations ? ` Le scénario y renvoie ${citations} fois.` : ""),
    deleted: (name: string) => `PNJ « ${name} » supprimé.`,
    portraitMissing: (file: ParamValue) =>
      `Le fichier du portrait est introuvable (${file}) : retirez le portrait avant de changer le PNJ de monde.`,
  },
  talentEditor: {
    editOf: (name: string) => `Modifier ${name}`,
    duplicateOf: (name: string) => `Dupliquer ${name} en talent maison`,
    newTalent: "+ Nouveau talent",
    title: "Modifier le talent maison",
    titleNew: "Nouveau talent maison",
    nameFr: "Nom en français (obligatoire)",
    nameEn: "Nom en anglais",
    nameRequired: "Indiquez au moins le nom en français.",
    descriptionFr: "Description en français",
    descriptionEn: "Description en anglais",
    syntax:
      "Mise en forme : **gras**, _italique_, et liens vers les règles, par exemple [[states:chancelant|chancelant]] ou [[qualities:perforant|Perforant]]. Sans version anglaise, le talent s’affiche en français avec la mention « FR seul ».",
    preview: "Aperçu",
    saved: (name: string) => `Talent « ${name} » enregistré.`,
    deleted: (name: string) => `Talent « ${name} » supprimé.`,
    confirmDelete: (npcs: number, links: number) =>
      "Supprimer ce talent ?" +
      (npcs ? ` ${npcs} PNJ l’utilise${npcs > 1 ? "nt" : ""}.` : "") +
      (links
        ? ` ${links} lien${links > 1 ? "s" : ""} dans les textes ne ${links > 1 ? "mèneront" : "mènera"} plus nulle part.`
        : ""),
  },
  ruleEditor: {
    duplicateOf: (name: string) => `Dupliquer ${name} en règle maison`,
    newRule: {
      states: "+ Nouvel état",
      qualities: "+ Nouvelle qualité",
      skills: "+ Nouvelle compétence",
    },
    title: {
      states: "Modifier l’état maison",
      qualities: "Modifier la qualité maison",
      skills: "Modifier la compétence maison",
    },
    titleNew: {
      states: "Nouvel état maison",
      qualities: "Nouvelle qualité maison",
      skills: "Nouvelle compétence maison",
    },
    characteristic: "Caractéristique",
    saved: (name: string) => `Règle « ${name} » enregistrée.`,
    deleted: (name: string) => `Règle « ${name} » supprimée.`,
    confirmDelete: (uses: number, links: number) =>
      "Supprimer cette règle ?" +
      (uses
        ? ` Elle est utilisée ${uses} fois (PNJ, armes ou combattants).`
        : "") +
      (links
        ? ` ${links} lien${links > 1 ? "s" : ""} dans les textes ne ${links > 1 ? "mèneront" : "mènera"} plus nulle part.`
        : ""),
  },
  freeText: {
    /** Badge on game text shown in its only language, "FR" or "EN". */
    only: (lang: string) => `${lang} seul`,
  },
  talents: {
    unavailable: (error: string) => `Talents indisponibles : ${error}`,
    search: "Rechercher des talents",
    searchPlaceholder: "Nom ou description…",
    tier: "Rang",
    allTiers: "Tous les rangs",
    tierN: (n: number) => `Rang ${n}`,
    activation: "Activation",
    allActivations: "Toutes activations",
    ranked: "Cumulable",
    rankedAll: "Cumulable ou non",
    notRanked: "Non cumulable",
    origin: "Origine",
    allOrigins: "Toutes origines",
    official: "Officiels",
    count: (n: number) => frCount(n, "talent", "talents"),
    countOf: (shown: number, total: number) =>
      `${shown} sur ${frCount(total, "talent", "talents")}`,
    empty:
      "Aucun talent trouvé dans DATA_DIR/talents. Ajoutez un fichier .json puis cliquez sur Actualiser.",
    noMatch: "Aucun talent ne correspond aux filtres.",
    close: "Fermer le talent",
    goTo: "Voir dans Talents",
  },
  activations: {
    passive: "Passif",
    "active-action": "Actif (action)",
    "active-maneuver": "Actif (manœuvre)",
    "active-incidental": "Actif (incident)",
    "active-incidental-out-of-turn": "Actif (incident, hors tour)",
  } satisfies Record<TalentActivation, string>,
  npcs: {
    unavailable: (error: string) => `PNJ indisponibles : ${error}`,
    search: "Rechercher des PNJ",
    searchPlaceholder: "Nom, type, compétence, talent, capacité, arme…",
    typeFilter: {
      label: "Type de PNJ",
      all: "Tous",
      minion: "Sbires",
      rival: "Rivaux",
      nemesis: "Némésis",
    },
    count: (n: number) => frCount(n, "PNJ", "PNJ"),
    countOf: (shown: number, total: number) =>
      `${shown} sur ${frCount(total, "PNJ", "PNJ")}`,
    emptyWorld: "Aucun PNJ dans ce monde.",
    noMatch: "Aucun PNJ ne correspond aux filtres.",
    initials: (name: string) => `Initiales de ${name}`,
    quantityFor: (name: string) => `Quantité pour ${name}`,
    addToCombat: "Au combat",
    added: (n: number) => `Ajouté au combat ×${n}`,
    sheet: "Fiche du PNJ",
    selectPrompt: "Sélectionnez un PNJ pour afficher sa fiche.",
  },
  adversaryTypes: {
    minion: "Sbire",
    rival: "Rival",
    nemesis: "Némésis",
  } satisfies Record<AdversaryType, string>,
  ranges: {
    engaged: "Engagé",
    short: "Courte",
    medium: "Moyenne",
    long: "Longue",
    extreme: "Extrême",
  } satisfies Record<NpcRange, string>,
  npcStats: {
    soak: (n: number) => `Encaissement ${n}`,
    wounds: (n: number) => `Blessures ${n}`,
    strain: (n: number) => `Stress ${n}`,
    defense: (melee: number, ranged: number) => `Défense ${melee}/${ranged}`,
    short: (
      soak: number,
      wounds: number,
      strain: number | undefined,
      melee: number,
      ranged: number,
    ) =>
      `Enc. ${soak} · Bl. ${wounds}${strain === undefined ? "" : ` · Str. ${strain}`} · Déf. ${melee}/${ranged}`,
  },
  portrait: {
    alt: (name: string) => `Portrait de ${name}`,
    zoom: (name: string) => `Agrandir le portrait de ${name}`,
    preview: "Aperçu du portrait",
    previewAlt: "Portrait du PNJ",
  },
  npcSheet: {
    characteristics: "Caractéristiques",
    characteristicNames: {
      brawn: "Vigueur",
      agility: "Agilité",
      intellect: "Intell.",
      cunning: "Ruse",
      willpower: "Volonté",
      presence: "Présence",
    } satisfies Record<keyof NpcCharacteristics, string>,
    skills: "Compétences",
    officialBooks: {
      core: "Livre de base",
      "expanded-players-guide": "Guide du joueur étendu",
      "realms-of-terrinoth": "Royaumes de Terrinoth",
      "lesser-evils": "Les Menaces de l’ombre",
      "shadow-of-the-beanstalk": "Shadow of the Beanstalk",
      "talents-expanded": "Genesys Talents Expanded",
    } satisfies Record<OfficialBook, string>,
    talents: "Talents",
    abilities: "Capacités",
    weapons: "Armes",
    equipment: "Équipement",
    gmNotes: "Notes du MJ",
    damage: (n: number) => `Dégâts ${n}`,
    critical: (n: number) => `Crit. ${n}`,
  },
  music: {
    player: "Lecteur de musique",
    noTrack: "Aucune piste",
    chooseTrack: "Choisissez une piste",
    tracks: "Pistes",
    playing: "en lecture",
    paused: "en pause",
    loop: "Boucle",
    play: "Lecture",
    pause: "Pause",
    restart: "Recommencer",
    errors: {
      playback: "Erreur de lecture YouTube",
      apiLoad: "Impossible de charger le lecteur YouTube",
    } satisfies Record<PlayerError, string>,
    search: "Rechercher une piste",
    searchPlaceholder: "Rechercher une piste…",
    list: "Liste des pistes",
    count: (shown: number, total: number) =>
      shown === total
        ? frCount(total, "piste", "pistes")
        : `${shown} sur ${frCount(total, "piste", "pistes")}`,
    noMatch: (query: string) => `Aucune piste ne correspond à « ${query} ».`,
    noTrackWorld: "Aucune piste pour ce monde.",
    global: "Global",
  },
  combat: {
    empty:
      "Aucun combattant. Ajoutez des adversaires depuis la colonne de gauche ou la page PNJ.",
    initiative: {
      title: "Initiative",
      round: (n: number) => `Round ${n}`,
      roundLabel: "Round",
      turnOf: "Au tour de",
      nobody: "—",
      next: "Suivant",
      reset: "Réinitialiser",
      addPc: "+ Créneau PJ",
      addNpc: "+ Créneau PNJ",
      slots: "Créneaux d’initiative",
      slotNumber: (n: number) => `Créneau ${n}`,
      pc: "PJ",
      npc: "PNJ",
      switchSide: (n: number, to: string) => `Créneau ${n} : passer à ${to}`,
      removeSlot: (n: number) => `Retirer le créneau ${n}`,
      whoPlays: "qui joue ?",
      play: (title: string) => `Faire jouer ${title}`,
      undo: (title: string, n: number) => `Annuler ${title} au créneau ${n}`,
      candidates: "Combattants disponibles",
    },
    adversariesColumn: "Adversaires",
    fightColumn: "Combat",
    sheetColumn: "Fiche",
    noSelection: "Cliquez sur un combattant pour afficher sa fiche complète.",
    count: (n: number) => `${n} en jeu`,
    clear: "Vider le combat",
    confirm: "Confirmer",
    cancel: "Annuler",
    list: "Combattants",
    addForm: "Ajouter des adversaires",
    selectNpc: "PNJ à ajouter",
    noNpcs: "Aucun PNJ disponible",
    quantity: "Quantité",
    add: "Ajouter",
    incapacitated: "Hors de combat",
    quick: {
      soak: "Enc.",
      defense: "Déf.",
      brawn: "Vig.",
      agility: "Agi.",
      willpower: "Vol.",
    },
    acted: "A joué",
    play: "Joue",
    playNamed: (title: string) => `Joue : ${title}`,
    groupStanding: (standing: number, total: number) =>
      `${standing}/${total} sbires`,
    remove: "Retirer",
    removeNamed: (title: string) => `Retirer ${title}`,
    wounds: {
      name: "Blessures",
      decrease: "Diminuer les blessures",
      increase: "Augmenter les blessures",
    },
    strain: {
      name: "Stress",
      decrease: "Diminuer le stress",
      increase: "Augmenter le stress",
    },
    crit: {
      button: "Critique",
      due: "Critique due",
      minionDropped: (who: string) => `${who} : un sbire tombe`,
      noTable:
        "Aucune table de blessures critiques valide : voir les avertissements des règles.",
      total: "Total final du jet de critique",
      placeholder: "Résultat",
      hint: (unhealed: number) =>
        `Total final, +${CRIT_STEP} par critique non soignée (${unhealed}) inclus`,
      add: "Ajouter",
      list: "Blessures critiques",
      heal: "Soigner",
      healNamed: (name: string) => `Soigner ${name}`,
      unknown: (total: number) => `Critique inconnue (total ${total})`,
      added: (name: string, who: string) => `${who} : ${name}`,
      severity: {
        easy: "Facile",
        average: "Moyenne",
        hard: "Difficile",
        daunting: "Intimidante",
      },
    },
    tokenColor: "Couleur du jeton",
    tokenButton: (token: number) => `Jeton ${token} : choisir la couleur`,
    noColor: "Aucune couleur",
    conditions: "États",
    addCondition: "+ État",
    removeCondition: (name: string) => `Retirer l’état ${name}`,
    colors: {
      orange: "Orange",
      purple: "Violet",
      green: "Vert",
      yellow: "Jaune",
      pink: "Rose",
      white: "Blanc",
      blue: "Bleu",
      brown: "Marron",
    } satisfies Record<CombatantColor, string>,
    sheet: "Fiche du combattant",
    openInNpc: "Ouvrir dans PNJ",
    npcMissing:
      "La fiche complète n’est pas disponible : ce PNJ n’est plus dans les données chargées.",
  },
  reference: { notFound: "Introuvable" },
  errors: {
    dataDirNotConfigured: () => "DATA_DIR n'est pas configuré",
    dataDirMissing: () => "Le dossier DATA_DIR n'existe pas",
    dataDirNotDirectory: () => "DATA_DIR n'est pas un dossier",
    dataDirUnreadable: () => "Le dossier DATA_DIR est illisible",
    invalidPath: () => "Chemin invalide",
    forbidden: () => "Accès interdit",
    notFound: () => "Introuvable",
    unsupportedMediaType: () => "Type de fichier non pris en charge",
    methodNotAllowed: () => "Méthode non autorisée",
    imageTypeMismatch: () =>
      "Le contenu du fichier ne correspond pas à son type d’image",
    payloadTooLarge: () => "Fichier trop volumineux (20 Mo maximum)",
    officialReadOnly: () => "Le contenu officiel est en lecture seule",
    idTaken: () => "La destination a déjà une entrée avec cet identifiant",
    invalidBody: () => "Les données envoyées ne sont pas valides",
    preconditionRequired: () => "La version modifiée n’est pas précisée",
    preconditionFailed: () => "Les données ont changé depuis leur lecture",
    internalError: () => "Erreur interne du serveur",
    notADirectory: () => "Ce n'est pas un dossier",
    notAFile: () => "Ce n'est pas un fichier",
    readDenied: () => "Lecture refusée : permission insuffisante",
    readError: ({ errno }) => `Lecture impossible (${errno})`,
    invalidJson: ({ line, column }) =>
      `JSON invalide (ligne ${line}, colonne ${column})`,
    catalogFileIsArray: () =>
      'Le fichier doit être un objet { "entries": [...] }, pas une liste',
    talentSubfolderIgnored: () =>
      "Fichier d’un sous-dossier de common/talents/, non fusionné : déplacez ses talents dans common/talents.json",
    fileNotObject: () => "Le fichier doit contenir un objet JSON",
    invalidType: ({ field }) => `Type invalide pour « ${field} »`,
    tooSmall: ({ field }) => `Valeur trop petite dans « ${field} »`,
    tooBig: ({ field }) => `Valeur trop grande dans « ${field} »`,
    invalidFormat: ({ field }) => `Format invalide pour « ${field} »`,
    invalidValue: ({ field }) => `Valeur invalide pour « ${field} »`,
    unrecognizedKeys: ({ field, keys }) =>
      `Clés inconnues dans « ${field} » : ${keys}`,
    invalidField: ({ field }) => `Champ « ${field} » invalide`,
    unknownRulesFile: () => "Fichier de règles inconnu, ignoré",
    duplicateRuleType: ({ type }) => `Type de règle en double : ${type}`,
    duplicateRuleId: ({ field, id }) =>
      `Identifiant de règle en double dans « ${field} » : ${id}`,
    duplicateTalentId: ({ field, id }) =>
      `Identifiant de talent en double dans « ${field} » : ${id}`,
    duplicateSkillId: ({ field, id }) =>
      `Identifiant de compétence en double dans « ${field} » : ${id}`,
    invalidYoutubeUrl: ({ field }) => `URL YouTube invalide dans « ${field} »`,
    unsafePortrait: ({ field }) => `Portrait non sûr dans « ${field} »`,
    unsafeIllustrationFile: ({ field }) =>
      `Fichier d'illustration non sûr dans « ${field} »`,
    illustrationFileMissing: ({ field, file }) =>
      `Fichier d'illustration introuvable dans « ${field} » : ${file}`,
    portraitFileMissing: ({ field, file }) =>
      `Portrait introuvable dans « ${field} » : ${file}`,
    unsupportedPortraitType: ({ field, ext }) =>
      `Type d'image de portrait non pris en charge dans « ${field} » : ${ext || "(aucune extension)"}`,
    duplicateIllustrationId: ({ field, id }) =>
      `Identifiant d'illustration en double dans « ${field} » : ${id}`,
    unknownRuleType: ({ ref }) => `Type de règle inconnu : ${ref}`,
    unknownRule: ({ ref }) => `Règle inconnue : ${ref}`,
    unknownTalent: ({ ref }) => `Talent inconnu : ${ref}`,
    unknownNpcReference: ({ ref }) => `PNJ inconnu dans le monde : ${ref}`,
    unknownIllustrationReference: ({ ref }) =>
      `Illustration inconnue ou ambiguë : ${ref}`,
    unknownSkillId: ({ field, id }) =>
      `Compétence inconnue dans « ${field} » : ${id}`,
    unknownTalentId: ({ field, id }) =>
      `Talent inconnu dans « ${field} » : ${id}`,
    unknownQualityId: ({ field, id }) =>
      `Qualité inconnue dans « ${field} » : ${id}`,
    talentRankMissing: ({ field, id }) =>
      `Le talent à rangs « ${id} » n’a pas de rang dans « ${field} »`,
    talentRankNotAllowed: ({ field, id }) =>
      `Le talent « ${id} » n’a pas de rangs, mais « ${field} » en donne un`,
  } satisfies ErrorMessages,
};

export type Catalog = typeof fr;

export const en: Catalog = {
  unknownError: (code) => `Unknown error (${code})`,
  custom: "Homebrew",
  shell: {
    appTitle: "GM Screen",
    pages: "Pages",
    shortcut: (key) => `Shortcut: ${key}`,
    language: "Language",
    languageTitle: "Screen language (shortcut: L)",
    world: "World",
    allWorlds: "All worlds",
    allWorldsGlobal: "All worlds (global)",
    rules: "Rules",
    rulesTitle: "Shortcut: R",
    refresh: "Refresh",
    themeToLight: "Light theme",
    themeToDark: "Dark theme",
    themeTitle: (label) => `${label} (shortcut: T)`,
  },
  pages: {
    scenario: "Scenario",
    combat: "Combat",
    npcs: "NPCs",
    talents: "Talents",
    images: "Illustrations",
  },
  filterBar: {
    clear: "Clear",
  },
  scenario: {
    toc: "Contents",
    pickWorld: "Pick a world to show its scenario.",
    noScenario: "No scenario.md in this world.",
    loading: "Loading the scenario…",
    edit: "Edit scenario",
    editorTitle: (world) => `Scenario · ${world}`,
    dirty: "Not saved",
    textLabel: "Scenario text (Markdown)",
    saved: (world) => `${world} scenario saved.`,
    unavailable: (error) => `Scenario unavailable: ${error}`,
    references: {
      title: "References",
      npcs: "NPCs",
      illustrations: "Illustrations",
      zoomOf: (title) => `Enlarge ${title}`,
      toggle: "References",
      close: "Close references",
      mention: "↑ mention",
      mentionOf: (name) => `Go to the mention of ${name}`,
    },
  },
  illustrations: {
    unavailable: (error) => `Illustrations unavailable: ${error}`,
    categoryFilter: "Category",
    all: "All",
    categories: {
      map: "Maps",
      place: "Places",
      npc: "NPCs",
      lore: "Lore",
      handout: "Handouts",
    },
    category: {
      map: "Map",
      place: "Place",
      npc: "NPC",
      lore: "Lore",
      handout: "Handout",
    },
    commonScope: "Common",
    count: (n) => enCount(n, "illustration", "illustrations"),
    emptyWorld: "No illustrations in this world.",
    emptyAll: "No illustrations.",
    emptyCategory: "No illustrations in this category.",
    showLarge: "Show full screen",
    zoomView: "Enlarged view",
  },
  illustrationEditor: {
    editOf: (title) => `Edit ${title}`,
    newIllustration: "+ New illustration",
    title: "Edit illustration",
    titleNew: "New illustration",
    image: "Image",
    drop: "Drop an image here",
    replace: "Replace",
    hint: "Drop an image on the frame or click it to choose one (PNG, JPEG, WebP, GIF or AVIF, up to 20 MB). Hover to replace it.",
    titleFr: "French title (required)",
    titleEn: "English title",
    titleRequired: "Enter at least the French title.",
    category: "Category",
    common: "Common (all worlds)",
    moved: (scope) => `The illustration will move to ${scope}.`,
    store:
      "The image is saved in the chosen World’s (or Common’s) images/illustrations/, its details in its illustrations.json.",
    saved: (title) => `Illustration “${title}” saved.`,
    confirmDelete: (n) =>
      n
        ? `Delete this illustration? The scenarios refer to it ${enCount(n, "time", "times")}.`
        : "Delete this illustration?",
    deleted: (title) => `Illustration “${title}” deleted.`,
  },
  load: {
    httpError: (status) => `Loading failed (HTTP ${status})`,
    invalidResponse: "Invalid response from the server",
    unreachable: "Server unreachable",
  },
  dataDir: {
    loading: "Loading data…",
    noWorlds:
      "No Worlds found in DATA_DIR. Add a World folder and click Refresh.",
    checkAndRefresh: "Check DATA_DIR, then click Refresh.",
  },
  warnings: {
    title: "Warnings",
    buttonTitle: "Problems found in the data files",
    summary: (warnings, files) =>
      `${enCount(warnings, "warning", "warnings")} in ${enCount(files, "file", "files")}`,
    close: "Close warnings",
  },
  names: {
    title: "Names",
    buttonTitle: "Shortcut: N",
    dialog: "Name generator",
    type: "Type",
    gender: "Gender",
    genderAll: "All",
    generate: "Generate",
    close: "Close names",
    copied: "Copied",
    copyFailed: "Copy failed",
    types: {
      human: "Human",
      elf: "Elf",
      dwarf: "Dwarf",
      demon: "Demon",
      angel: "Angel",
      deity: "Deity",
      robot: "Robot",
      pet: "Pet",
    },
  },
  translations: {
    title: "Translations",
    buttonTitle: "English translation coverage",
    subtitle: "Fields without English, with their French text",
    coverage: "Coverage per resource",
    everything: "All",
    allTranslated: "Everything is translated for this resource.",
    unavailable: (error) => `Translations unavailable: ${error}`,
    close: "Close translations",
  },
  counter: {
    decrease: (label) => `Decrease ${label}`,
    increase: (label) => `Increase ${label}`,
  },
  refresh: {
    done: "Data reloaded",
    failed: "Reload failed",
  },
  rules: {
    states: "Conditions",
    qualities: "Qualities",
    skills: "Skills",
    criticalInjuries: "Critical injuries",
    unavailable: (error) => `Rules unavailable: ${error}`,
    empty:
      "No rules found in DATA_DIR/common/rules. Add states.json or qualities.json and click Refresh.",
    close: "Close rules",
    search: "Search rules",
    searchPlaceholder: "Search by name or description…",
    filterByType: "Rule type",
    tag: { states: "Condition", qualities: "Quality", skills: "Skill" },
    count: {
      states: (n) => enCount(n, "condition", "conditions"),
      qualities: (n) => enCount(n, "quality", "qualities"),
      skills: (n) => enCount(n, "skill", "skills"),
      criticalInjuries: (n) =>
        enCount(n, "critical injury", "critical injuries"),
    },
    crit: {
      hint: `d100 + ${CRIT_STEP} per Critical injury already suffered`,
      roll: "Roll",
      result: "Result",
      severity: "Severity",
      table: "Critical injury table",
      rollInput: "d100 roll",
      suffered: "Criticals already suffered",
      sufferedMore: "One more Critical",
      sufferedLess: "One fewer Critical",
      lookup: (total) => `Total ${total}`,
      none: "—",
    },
    noMatch: "No rule matches the filter.",
    closeRule: "Close rule",
    goTo: "Open in Rules",
  },
  markdownField: {
    toolbar: "Formatting",
    bold: "Bold",
    italic: "Italic",
    boldTitle: "Bold (Ctrl+B)",
    italicTitle: "Italic (Ctrl+I)",
    boldPlaceholder: "bold text",
    italicPlaceholder: "italic text",
    link: "Link to a rule",
    linkTitle: "Insert a link to a condition, quality or talent (Ctrl+K)",
    search: "Search a condition, quality, talent…",
    close: "Close",
    filterByType: "Link type",
    all: "All",
    noResult: "No rule matches.",
    hint: "Enter inserts the first result. Select words before opening to use them as the link text.",
    hintSelection: (text) => `The link will read “${text}”.`,
    talents: { segment: "Talents", tag: "Talent" },
    npcs: { segment: "NPCs", tag: "NPC" },
    illustrations: { segment: "Illustrations", tag: "Illustration" },
    notFound: (n) => enCount(n, "reference not found", "references not found"),
    document: {
      lineType: "Line type",
      p: "Text",
      h1: "Title",
      h2: "Section",
      h3: "Sub-section",
      li: "Bullet",
      quote: "Read-aloud quote",
      bulletList: "Bullet list",
      quoteButton: "Quote to read to the players",
      tableButton: "Insert a table",
      table: "Table",
      act: "Act",
      ref: "Reference",
      actHint: "Trigger · Clues · Transition",
      blocks: "Blocks",
      noBlock: "No block matches.",
      link: "Reference",
      linkTitle:
        "Insert an NPC, illustration or rule (Ctrl+K, or type [[ or @)",
      search: "Search an NPC, illustration, rule…",
      pickerHint:
        "Enter inserts the first result. An NPC or illustration shows with its name; select words before opening for other text.",
      hint: "/ at the start of a line: blocks · [[ or @: references · Enter continues a list, twice ends it · Ctrl+B, Ctrl+I, Ctrl+K",
      tableBlock:
        "| Column 1 | Column 2 | Column 3 |\n| --- | --- | --- |\n|  |  |  |\n|  |  |  |",
      actBlock: (numeral) =>
        `### Act ${numeral} — Title\n\n- **Trigger**: \n- **Clues / Leads**: \n- **Transition**: `,
    },
  },
  editor: {
    save: "Save",
    cancel: "Cancel",
    close: "Close",
    conflict: "The file changed since you opened the editor.",
    conflictSave:
      "Reload shows the file’s version and drops yours. Overwrite saves yours in its place.",
    conflictDelete:
      "Reload shows the file’s version and drops your changes. Delete anyway removes those changes too.",
    reload: "Reload",
    overwrite: "Overwrite",
    deleteAnyway: "Delete anyway",
    delete: "Delete",
    deleteKeep: "Keep",
    deleteForGood: "Delete permanently",
    deleteFinal: "This can’t be undone.",
    discardQuestion: "Discard your changes?",
    discard: "Discard",
    keepEditing: "Keep editing",
    unsavedWorld: "Save or discard your changes before changing world.",
  },
  npcEditor: {
    newNpc: "+ New NPC",
    edit: "Edit",
    duplicate: "Duplicate",
    titleNew: "New NPC",
    title: "Edit NPC",
    nameFr: "Name (French, required)",
    nameEn: "Name (English)",
    nameRequired: "Enter the NPC’s name.",
    portrait: "Portrait",
    portraitDrop: "Drop an image here",
    portraitReplace: "Replace",
    portraitRemove: "Remove",
    portraitHint:
      "Drop an image or click to choose one (PNG, JPEG, WebP, GIF or AVIF, up to 20 MB); hover to replace or remove it. It is saved in the World’s images/pnj/. Without an image, the sheet shows initials.",
    type: "Type",
    file: (path) => `File: ${path}`,
    moved: (world, from, refs) =>
      `The NPC will move to ${world}.` +
      (refs
        ? ` The ${from} scenario refers to it ${refs} time${refs > 1 ? "s" : ""}; ${refs > 1 ? "those links" : "that link"} will lead nowhere.`
        : ""),
    characteristics: "Characteristics",
    derived: "Derived values",
    soak: "Soak",
    woundThreshold: "Wound threshold",
    strainThreshold: "Strain threshold",
    melee: "Melee defense",
    ranged: "Ranged defense",
    skills: "Skills",
    skill: "Skill",
    rank: "Rank",
    addSkill: "+ Skill",
    minionRank: "Minions: the skill is the group’s, leave the rank empty.",
    talents: "Talents",
    talent: "Talent",
    addTalent: "+ Talent",
    noteFr: "Note (French)",
    noteEn: "Note (English)",
    noteHint: "Without a note, the sheet shows the talent’s description.",
    fieldName: "Name",
    fieldNote: "Note",
    fieldEffect: "Effect",
    addAbility: "+ Ability",
    rowNameFr: "Name (French)",
    rowNameEn: "Name (English)",
    effectFr: "Effect (French)",
    effectEn: "Effect (English)",
    addWeapon: "+ Weapon",
    damage: "Damage",
    critical: "Critical",
    range: "Range",
    qualities: "Qualities:",
    quality: "Quality",
    rating: "Rating",
    addQuality: "+ Quality",
    addItem: "+ Item",
    itemFr: "Item (French)",
    itemEn: "Item (English)",
    notesFr: "GM notes (French)",
    notesEn: "GM notes (English)",
    remove: (what) => `Remove: ${what}`,
    none: "—",
    saved: (name) => `NPC “${name}” saved.`,
    confirmDelete: (combatants, citations) =>
      "Delete this NPC?" +
      (combatants
        ? ` ${combatants} combatant${combatants > 1 ? "s" : ""} in play will be removed.`
        : "") +
      (citations
        ? ` The scenario refers to it ${citations} time${citations > 1 ? "s" : ""}.`
        : ""),
    deleted: (name) => `NPC “${name}” deleted.`,
    portraitMissing: (file) =>
      `The portrait file is missing (${file}): remove the portrait before moving the NPC to another World.`,
  },
  talentEditor: {
    editOf: (name) => `Edit ${name}`,
    duplicateOf: (name) => `Duplicate ${name} as a homebrew talent`,
    newTalent: "+ New talent",
    title: "Edit homebrew talent",
    titleNew: "New homebrew talent",
    nameFr: "French name (required)",
    nameEn: "English name",
    nameRequired: "Enter at least the French name.",
    descriptionFr: "French description",
    descriptionEn: "English description",
    syntax:
      "Formatting: **bold**, _italic_, and links to rules such as [[states:chancelant|staggered]] or [[qualities:perforant|Pierce]]. Without an English version, the talent shows in French marked “FR only”.",
    preview: "Preview",
    saved: (name) => `Talent “${name}” saved.`,
    deleted: (name) => `Talent “${name}” deleted.`,
    confirmDelete: (npcs, links) =>
      "Delete this talent?" +
      (npcs ? ` ${npcs} NPC${npcs > 1 ? "s use" : " uses"} it.` : "") +
      (links
        ? ` ${links} link${links > 1 ? "s" : ""} in texts will lead nowhere.`
        : ""),
  },
  ruleEditor: {
    duplicateOf: (name) => `Duplicate ${name} as a homebrew rule`,
    newRule: {
      states: "+ New condition",
      qualities: "+ New quality",
      skills: "+ New skill",
    },
    title: {
      states: "Edit homebrew condition",
      qualities: "Edit homebrew quality",
      skills: "Edit homebrew skill",
    },
    titleNew: {
      states: "New homebrew condition",
      qualities: "New homebrew quality",
      skills: "New homebrew skill",
    },
    characteristic: "Characteristic",
    saved: (name) => `Rule “${name}” saved.`,
    deleted: (name) => `Rule “${name}” deleted.`,
    confirmDelete: (uses, links) =>
      "Delete this rule?" +
      (uses
        ? ` It is used ${uses} time${uses > 1 ? "s" : ""} (NPCs, weapons or combatants).`
        : "") +
      (links
        ? ` ${links} link${links > 1 ? "s" : ""} in texts will lead nowhere.`
        : ""),
  },
  freeText: {
    only: (lang) => `${lang} only`,
  },
  talents: {
    unavailable: (error) => `Talents unavailable: ${error}`,
    search: "Search talents",
    searchPlaceholder: "Name or description…",
    tier: "Tier",
    allTiers: "All tiers",
    tierN: (n) => `Tier ${n}`,
    activation: "Activation",
    allActivations: "All activations",
    ranked: "Ranked",
    rankedAll: "Ranked or not",
    notRanked: "Not ranked",
    origin: "Origin",
    allOrigins: "All origins",
    official: "Official",
    count: (n) => enCount(n, "talent", "talents"),
    countOf: (shown, total) =>
      `${shown} of ${enCount(total, "talent", "talents")}`,
    empty:
      "No talents found in DATA_DIR/talents. Add a .json file and click Refresh.",
    noMatch: "No talent matches the filters.",
    close: "Close talent",
    goTo: "See in Talents",
  },
  activations: {
    passive: "Passive",
    "active-action": "Active (Action)",
    "active-maneuver": "Active (Maneuver)",
    "active-incidental": "Active (Incidental)",
    "active-incidental-out-of-turn": "Active (Incidental, Out of Turn)",
  },
  npcs: {
    unavailable: (error) => `NPCs unavailable: ${error}`,
    search: "Search NPCs",
    searchPlaceholder: "Name, type, skill, talent, ability, weapon…",
    typeFilter: {
      label: "NPC type",
      all: "All",
      minion: "Minions",
      rival: "Rivals",
      nemesis: "Nemeses",
    },
    count: (n) => enCount(n, "NPC", "NPCs"),
    countOf: (shown, total) => `${shown} of ${enCount(total, "NPC", "NPCs")}`,
    emptyWorld: "No NPCs in this world.",
    noMatch: "No NPCs match the filters.",
    initials: (name) => `${name} portrait placeholder`,
    quantityFor: (name) => `Quantity for ${name}`,
    addToCombat: "To combat",
    added: (n) => `Added to combat ×${n}`,
    sheet: "NPC sheet",
    selectPrompt: "Select an NPC to show their sheet.",
  },
  adversaryTypes: {
    minion: "Minion",
    rival: "Rival",
    nemesis: "Nemesis",
  },
  ranges: {
    engaged: "Engaged",
    short: "Short",
    medium: "Medium",
    long: "Long",
    extreme: "Extreme",
  },
  npcStats: {
    soak: (n) => `Soak ${n}`,
    wounds: (n) => `Wounds ${n}`,
    strain: (n) => `Strain ${n}`,
    defense: (melee, ranged) => `Defense ${melee}/${ranged}`,
    short: (soak, wounds, strain, melee, ranged) =>
      `Soak ${soak} · WT ${wounds}${strain === undefined ? "" : ` · ST ${strain}`} · Def. ${melee}/${ranged}`,
  },
  portrait: {
    alt: (name) => `${name} portrait`,
    zoom: (name) => `Zoom portrait of ${name}`,
    preview: "Portrait preview",
    previewAlt: "NPC portrait",
  },
  npcSheet: {
    characteristics: "Characteristics",
    characteristicNames: {
      brawn: "Brawn",
      agility: "Agility",
      intellect: "Intellect",
      cunning: "Cunning",
      willpower: "Willpower",
      presence: "Presence",
    },
    skills: "Skills",
    officialBooks: {
      core: "Core Rulebook",
      "expanded-players-guide": "Expanded Player’s Guide",
      "realms-of-terrinoth": "Realms of Terrinoth",
      "lesser-evils": "Lesser Evils",
      "shadow-of-the-beanstalk": "Shadow of the Beanstalk",
      "talents-expanded": "Genesys Talents Expanded",
    } satisfies Record<OfficialBook, string>,
    talents: "Talents",
    abilities: "Abilities",
    weapons: "Weapons",
    equipment: "Equipment",
    gmNotes: "GM notes",
    damage: (n) => `Damage ${n}`,
    critical: (n) => `Crit. ${n}`,
  },
  music: {
    player: "Music player",
    noTrack: "No track",
    chooseTrack: "Choose a track",
    tracks: "Tracks",
    playing: "playing",
    paused: "paused",
    loop: "Loop",
    play: "Play",
    pause: "Pause",
    restart: "Restart",
    errors: {
      playback: "YouTube playback error",
      apiLoad: "Could not load the YouTube player",
    },
    search: "Search a track",
    searchPlaceholder: "Search a track…",
    list: "Track list",
    count: (shown, total) =>
      shown === total
        ? enCount(total, "track", "tracks")
        : `${shown} of ${enCount(total, "track", "tracks")}`,
    noMatch: (query) => `No tracks match "${query}".`,
    noTrackWorld: "No track for this world.",
    global: "Global",
  },
  combat: {
    empty:
      "No combatants. Add adversaries from the left column or the NPCs page.",
    initiative: {
      title: "Initiative",
      round: (n) => `Round ${n}`,
      roundLabel: "Round",
      turnOf: "Now playing",
      nobody: "—",
      next: "Next",
      reset: "Reset",
      addPc: "+ PC slot",
      addNpc: "+ NPC slot",
      slots: "Initiative slots",
      slotNumber: (n) => `Slot ${n}`,
      pc: "PC",
      npc: "NPC",
      switchSide: (n, to) => `Slot ${n}: switch to ${to}`,
      removeSlot: (n) => `Remove slot ${n}`,
      whoPlays: "who plays?",
      play: (title) => `Let ${title} play`,
      undo: (title, n) => `Undo ${title} in slot ${n}`,
      candidates: "Available combatants",
    },
    adversariesColumn: "Adversaries",
    fightColumn: "Fight",
    sheetColumn: "Sheet",
    noSelection: "Click a combatant to show their full sheet.",
    count: (n) => `${n} in play`,
    clear: "Clear combat",
    confirm: "Confirm",
    cancel: "Cancel",
    list: "Combatants",
    addForm: "Add adversaries",
    selectNpc: "NPC to add",
    noNpcs: "No NPCs available",
    quantity: "Quantity",
    add: "Add",
    incapacitated: "Incapacitated",
    quick: {
      soak: "Soak",
      defense: "Def.",
      brawn: "Br.",
      agility: "Ag.",
      willpower: "Will",
    },
    acted: "Acted",
    play: "Acts",
    playNamed: (title) => `Acts: ${title}`,
    groupStanding: (standing, total) => `${standing}/${total} minions`,
    remove: "Remove",
    removeNamed: (title) => `Remove ${title}`,
    wounds: {
      name: "Wounds",
      decrease: "Decrease Wounds",
      increase: "Increase Wounds",
    },
    strain: {
      name: "Strain",
      decrease: "Decrease Strain",
      increase: "Increase Strain",
    },
    crit: {
      button: "Critical",
      due: "Critical due",
      minionDropped: (who) => `${who}: a minion dropped`,
      noTable: "No valid Critical injury table: see the rules warnings.",
      total: "Final Critical roll total",
      placeholder: "Result",
      hint: (unhealed: number) =>
        `Final total, +${CRIT_STEP} per unhealed Critical (${unhealed}) included`,
      add: "Add",
      list: "Critical injuries",
      heal: "Heal",
      healNamed: (name) => `Heal ${name}`,
      unknown: (total) => `Unknown Critical (total ${total})`,
      added: (name, who) => `${who}: ${name}`,
      severity: {
        easy: "Easy",
        average: "Average",
        hard: "Hard",
        daunting: "Daunting",
      },
    },
    tokenColor: "Token colour",
    tokenButton: (token) => `Token ${token}: choose colour`,
    noColor: "No colour",
    conditions: "States",
    addCondition: "+ State",
    removeCondition: (name) => `Remove state ${name}`,
    colors: {
      orange: "Orange",
      purple: "Purple",
      green: "Green",
      yellow: "Yellow",
      pink: "Rose",
      white: "White",
      blue: "Blue",
      brown: "Brown",
    },
    sheet: "Combatant sheet",
    openInNpc: "Open in NPCs",
    npcMissing:
      "Full NPC stats are unavailable because this NPC is no longer in the loaded data.",
  },
  reference: { notFound: "Not found" },
  errors: {
    dataDirNotConfigured: () => "DATA_DIR is not configured",
    dataDirMissing: () => "The DATA_DIR folder does not exist",
    dataDirNotDirectory: () => "DATA_DIR is not a folder",
    dataDirUnreadable: () => "The DATA_DIR folder cannot be read",
    invalidPath: () => "Invalid path",
    forbidden: () => "Access forbidden",
    notFound: () => "Not found",
    unsupportedMediaType: () => "Unsupported file type",
    methodNotAllowed: () => "Method not allowed",
    imageTypeMismatch: () => "The file’s content does not match its image type",
    payloadTooLarge: () => "File too large (20 MB at most)",
    officialReadOnly: () => "Official content is read-only",
    idTaken: () => "The destination already has an entry with this id",
    invalidBody: () => "The data sent is not valid",
    preconditionRequired: () => "The version being changed is not given",
    preconditionFailed: () => "The data changed since it was read",
    internalError: () => "Internal server error",
    notADirectory: () => "Not a folder",
    notAFile: () => "Not a file",
    readDenied: () => "Cannot read the file: permission denied",
    readError: ({ errno }) => `Cannot read the file (${errno})`,
    invalidJson: ({ line, column }) =>
      `Invalid JSON (line ${line}, column ${column})`,
    catalogFileIsArray: () =>
      'The file must be an object { "entries": [...] }, not a list',
    talentSubfolderIgnored: () =>
      "File in a subfolder of common/talents/, not merged: move its talents to common/talents.json",
    fileNotObject: () => "The file must hold a JSON object",
    invalidType: ({ field }) => `Invalid type for “${field}”`,
    tooSmall: ({ field }) => `Value too small in “${field}”`,
    tooBig: ({ field }) => `Value too big in “${field}”`,
    invalidFormat: ({ field }) => `Invalid format for “${field}”`,
    invalidValue: ({ field }) => `Invalid value for “${field}”`,
    unrecognizedKeys: ({ field, keys }) =>
      `Unknown keys in “${field}”: ${keys}`,
    invalidField: ({ field }) => `Invalid field “${field}”`,
    unknownRulesFile: () => "Unknown rules file, ignored",
    duplicateRuleType: ({ type }) => `Duplicate rule type: ${type}`,
    duplicateRuleId: ({ field, id }) =>
      `Duplicate rule id in “${field}”: ${id}`,
    duplicateTalentId: ({ field, id }) =>
      `Duplicate talent id in “${field}”: ${id}`,
    duplicateSkillId: ({ field, id }) =>
      `Duplicate skill id in “${field}”: ${id}`,
    invalidYoutubeUrl: ({ field }) => `Invalid YouTube URL in “${field}”`,
    unsafePortrait: ({ field }) => `Unsafe portrait in “${field}”`,
    unsafeIllustrationFile: ({ field }) =>
      `Unsafe illustration file in “${field}”`,
    illustrationFileMissing: ({ field, file }) =>
      `Illustration file not found in “${field}”: ${file}`,
    portraitFileMissing: ({ field, file }) =>
      `Portrait file not found in “${field}”: ${file}`,
    unsupportedPortraitType: ({ field, ext }) =>
      `Unsupported portrait image type in “${field}”: ${ext || "(no extension)"}`,
    duplicateIllustrationId: ({ field, id }) =>
      `Duplicate illustration id in “${field}”: ${id}`,
    unknownRuleType: ({ ref }) => `Unknown rule type: ${ref}`,
    unknownRule: ({ ref }) => `Unknown rule: ${ref}`,
    unknownTalent: ({ ref }) => `Unknown talent: ${ref}`,
    unknownNpcReference: ({ ref }) => `Unknown NPC in this World: ${ref}`,
    unknownIllustrationReference: ({ ref }) =>
      `Unknown or ambiguous Illustration: ${ref}`,
    unknownSkillId: ({ field, id }) => `Unknown skill in “${field}”: ${id}`,
    unknownTalentId: ({ field, id }) => `Unknown talent in “${field}”: ${id}`,
    unknownQualityId: ({ field, id }) => `Unknown quality in “${field}”: ${id}`,
    talentRankMissing: ({ field, id }) =>
      `Ranked talent “${id}” has no rank in “${field}”`,
    talentRankNotAllowed: ({ field, id }) =>
      `Talent “${id}” is not ranked, but “${field}” gives it a rank`,
  },
};

export const CATALOGS: Readonly<Record<Language, Catalog>> = { fr, en };

/** Every param any code takes, a missing one shown as "?". */
const fillParams = (
  params: Readonly<Record<string, ParamValue>>,
): Record<ParamName, string> => {
  const value = (name: ParamName) => String(params[name] ?? "?");
  return {
    field: value("field"),
    keys: value("keys"),
    type: value("type"),
    id: value("id"),
    ref: value("ref"),
    ext: value("ext"),
    errno: value("errno"),
    line: value("line"),
    column: value("column"),
    file: value("file"),
  };
};

/**
 * Translates an error code from the API. The code is a plain string because
 * the server may be newer than the web app: an unknown one gets a fallback.
 */
export const translateError = (
  catalog: Catalog,
  code: string,
  params: Readonly<Record<string, ParamValue>>,
): string =>
  isErrorCode(code)
    ? catalog.errors[code](fillParams(params))
    : catalog.unknownError(code);

/** A load failure as a code, translated when shown so it follows the Language. */
export type LoadError = {
  code: string;
  params: Readonly<Record<string, ParamValue>>;
};

/** Failures the web app detects itself, with no server code to translate. */
export const NETWORK_ERRORS = {
  unreachable: "network.unreachable",
  httpError: "network.httpError",
  invalidResponse: "network.invalidResponse",
} as const;

/** A move refused: the saved portrait's file is gone, so it cannot follow. */
export const PORTRAIT_MISSING = "move.portraitMissing";

const NETWORK_TEXT: Readonly<
  Record<string, (catalog: Catalog, error: LoadError) => string>
> = {
  [NETWORK_ERRORS.unreachable]: (c) => c.load.unreachable,
  [NETWORK_ERRORS.invalidResponse]: (c) => c.load.invalidResponse,
  [NETWORK_ERRORS.httpError]: (c, { params }) =>
    c.load.httpError(params.status ?? "?"),
  [PORTRAIT_MISSING]: (c, { params }) =>
    c.npcEditor.portraitMissing(params.file ?? "?"),
};

export const loadErrorText = (catalog: Catalog, error: LoadError): string =>
  NETWORK_TEXT[error.code]?.(catalog, error) ??
  translateError(catalog, error.code, error.params);
