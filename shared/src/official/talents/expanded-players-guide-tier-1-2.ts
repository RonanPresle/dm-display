import type { OfficialTalent } from "../types.ts";

/** Expanded Player's Guide tier 1 and 2 talents: the magic talents (pp. 95-96 of the English edition). */
export const EXPANDED_PLAYERS_GUIDE_TIER_1_2_TALENTS: readonly OfficialTalent[] =
  [
    {
      id: "component-casting",
      tier: 1,
      activation: "active-incidental",
      ranked: false,
      source: "expanded-players-guide",
      name: { fr: "Incantation à composante", en: "Component Casting" },
      description: {
        fr: "Quand le personnage lance un sort, il peut utiliser ce talent pour consommer un objet matériel et ajouter [fortune] au test. L’objet n’a pas besoin d’être cher ou rare, mais il doit être en rapport avec le thème du sort, être à la disposition du personnage et recevoir l’approbation du MJ. Par exemple : une allumette ou un peu de soufre pour un sort d’Attaque doté de l’attribut Brûlure, un morceau de verre pour un sort de Prédiction ou un bout de bandage pour un sort de Guérison.",
        en: "When your character casts a spell, they may use this talent to consume a physical item and add [boost] to the check. The item does not have to be expensive or rare, but it does have to be thematically appropriate for the spell, available to your character, and subject to your GM’s approval. Some examples include a match or bit of sulphur for an Attack spell with the Burn quality, a piece of glass for a Predict spell, or a scrap of bandage for a Heal spell.",
      },
    },
    {
      id: "elementalist",
      tier: 1,
      activation: "passive",
      ranked: false,
      source: "expanded-players-guide",
      name: { fr: "Élémentaliste", en: "Elementalist" },
      description: {
        fr: "Quand le personnage achète ce talent, choisissez l’un des effets de sort d’Attaque suivants (et l’élément qui lui est associé) : Feu (feu), Glacial (eau), Impact (terre) ou Éclair (air). Chaque fois que le personnage lance un sort d’Attaque, il ajoute toujours l’effet choisi au sort sans augmenter la difficulté. En revanche, il ne peut jamais ajouter l’un des trois autres effets à un sort qu’il lance.",
        en: "When your character purchases this talent, choose one of the following attack spell effects (and the element associated with it): Fire (fire), Ice (water), Impact (earth), or Lightning (air). Whenever your character casts an Attack spell, they always add the chosen effect to the spell without increasing the difficulty. However, they may never add any of the other three effects to a spell they cast.",
      },
    },
    {
      id: "ensorcelled",
      tier: 1,
      activation: "active-incidental",
      ranked: false,
      source: "expanded-players-guide",
      name: { fr: "Ensorcelé", en: "Ensorcelled" },
      description: {
        fr: "Si le personnage a au moins un rang dans une compétence magique, il peut utiliser ce talent une fois par rencontre pour ajouter [avantage] au résultat de son prochain test de compétence sociale.\n\nDe plus, ce talent a un effet narratif passif : l’apparence du personnage est subtilement embellie par sa magie. Les autres ne la perçoivent pas comme surnaturelle, mais peuvent en être légèrement mal à l’aise. La forme que prend cette transformation est laissée à votre choix, avec l’approbation du MJ, mais elle doit reposer sur la compétence magique que possède le personnage (ainsi que sur son passé). Un personnage doté de la compétence Divin peut toujours avoir le teint éclatant de santé, ou ses yeux peuvent brièvement rougeoyer. Un personnage doté de la compétence Origines peut être entouré d’une odeur de pin frais, ou sa voix peut avoir un grondement intimidant. Un personnage doté de la compétence Arcanes peut avoir les cheveux ébouriffés par des vents indétectables, ou, quand il porte un chapeau ou une capuche, son visage peut être masqué par des ombres étrangement profondes.",
        en: "If your character has at least one rank in a magic skill, once per encounter, they may use this talent to add [advantage] to the result their next social skill check.\n\nAdditionally, this has a passive narrative effect; your character’s appearance is subtly enhanced by their magic. Others do not note it as supernatural, but may be slightly put off. What form this enhancement takes is up to you, with your GM’s approval, but it should be based on the magic skill your character possesses (as well as their backstory). A character with the Divine skill may always be flushed with good health, or their eyes may flash red momentarily. A character with the Primal skill may be surrounded by the scent of fresh pine, or their voice may have an intimidating growl. A character with the Arcana skill may have their hair tousled by undetectable winds, or when they wear a hat or hood, their face might be obscured by strangely deep shadows.",
      },
    },
    {
      id: "brilliant-casting",
      tier: 2,
      activation: "active-incidental",
      ranked: false,
      source: "expanded-players-guide",
      name: { fr: "Incantation brillante", en: "Brilliant Casting" },
      description: {
        fr: "Quand le personnage lance un sort, vous pouvez dépenser un Point Narratif pour utiliser ce talent et ajouter aux résultats un nombre de [avantage] égal aux rangs de Connaissance du personnage.",
        en: "When your character casts a spell, you may spend one Story Point to use this talent to add [advantage] equal to your character’s ranks in Knowledge to the results.",
      },
    },
    {
      id: "ensorcelled-improved",
      tier: 2,
      activation: "passive",
      ranked: false,
      source: "expanded-players-guide",
      name: { fr: "Ensorcelé (amélioré)", en: "Ensorcelled (Improved)" },
      description: {
        fr: "Le personnage doit avoir acheté le talent Ensorcelé pour bénéficier de ce talent. Si le personnage a au moins deux rangs dans une compétence magique, quand il utilise le talent Ensorcelé, il peut ajouter [succès] [avantage] à son prochain test de compétence sociale (au lieu de [avantage]).\n\nAprès l’achat de ce talent, l’apparence du personnage est désormais nettement modifiée par sa magie. La forme que prend cette transformation est laissée à votre choix, avec l’approbation du MJ, mais elle doit reposer sur la compétence magique que possède le personnage ainsi que sur l’embellissement qu’il possédait à l’origine grâce au talent Ensorcelé.",
        en: "Your character must have purchased the Ensorcelled talent to benefit from this talent. If your character has at least two ranks in a magic skill, when using the Ensorcelled talent, they may add [success] [advantage] to their next social skill check (instead of [advantage]).\n\nAfter purchasing this talent, your character’s appearance is now noticeably changed by their magic. What form this enhancement takes is up to you, with your GM’s approval, but it should be based on the magic skill your character possesses as well as the enhancement they originally possessed with the Ensorcelled talent.",
      },
    },
  ];
