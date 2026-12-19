import type { OfficialRule } from "../types.ts";

/**
 * Core Rulebook item qualities (“Item Qualities”, pp. 86-89 of the English
 * edition, same pages in the French one, where they are called “attributs”).
 * Each text opens with the quality’s kind, “(Passive)” or “(Active)”. Dice
 * glyphs are written as words.
 */
export const CORE_QUALITIES: readonly OfficialRule[] = [
  {
    id: "accurate",
    name: { fr: "Précis", en: "Accurate" },
    description: {
      fr: "(passif) Du fait de leur conception et de leur technologie avancée, les armes précises sont faciles à manier et améliorent la visée. Les personnages qui les utilisent ajoutent un dé de malus à leurs tests de combat tant qu’ils utilisent cette arme.",
      en: "(Passive) Accurate weapons are easier to aim or wield, whether through design or technology. For each level of this quality, the attacker adds a setback die to their combat checks while using this weapon.",
    },
    source: "core",
  },
  {
    id: "auto-fire",
    name: { fr: "Automatique", en: "Auto-Fire" },
    description: {
      fr: "(déclenché) Une arme automatique peut être réglée pour tirer des fléchettes, des balles ou n’importe quel autre type de projectiles, en rafale. L’avantage avec ces tirs de zone, c’est qu’ils ont des chances de toucher plusieurs cibles, ou d’en toucher une à plusieurs reprises. En règle générale, les armes automatiques sont assez peu précises, le personnage qui s’en sert doit donc ajouter un dé de difficulté à son test d’attaque. Il peut choisir de ne pas tirer en rafale et d’effectuer ainsi une attaque normale. Dans ce cas, il ne pourra pas déclencher l’attribut, mais ne subit pas non plus de malus. Lorsqu’un personnage touche sa cible avec une arme automatique, il peut dépenser deux avantages pour déclencher l’attribut ; il peut le faire à plusieurs reprises. Pour chaque activation, l’arme inflige un coup supplémentaire dont les dégâts correspondent aux dégâts de base plus le nombre de succès nets obtenus au test. Ces coups supplémentaires toucheront soit plusieurs fois la cible initiale, soit plusieurs cibles, toujours dans la limite de la portée de l’arme. Si le personnage souhaite tirer en rafale sur plus d’un ennemi, il doit le déclarer avant d’effectuer son test. Dans ce cas, la cible initiale sera toujours celle bénéficiant de la plus haute difficulté et de la meilleure défense (quand ce n’est pas le même ennemi qui possède les deux, le MJ choisit lequel des deux encaisse ce premier coup). Les coups supplémentaires peuvent être répartis entre n’importe quelles cibles désignées du moment qu’elles sont à portée, y compris la cible initiale. Les armes automatiques peuvent infliger des blessures critiques à chaque coup généré par l’attaque, selon les règles normales : la blessure critique doit être appliquée à la cible du coup particulier.",
      en: "(Active) A weapon with Auto-fire can be set to shoot in rapid succession and potentially spray an area with bolts, flechettes, slugs, or other types of projectiles. The advantage in using Auto-fire is that it has the chance to hit multiple targets or to hit a single target multiple times. As attacking with a weapon on Auto-fire is generally less accurate, the attacker must increase the difficulty of the combat check by one difficulty die. The user may choose not to use the Auto-fire quality on a weapon; in this case, they cannot trigger the quality but also do not suffer the aforementioned penalty. If the attack hits, the attacker can trigger Auto-fire by spending two advantages. Auto-fire can be triggered multiple times. Each time the attacker triggers Auto-fire, it deals an additional hit to the target. Each of these counts as an additional hit from that weapon, and each hit deals base damage plus the number of successes on the check. These additional hits can be allocated to the original target, or to other targets within range of the weapon. If the attacker wishes to hit multiple targets, they must decide to do so before making the check. Furthermore, if they wish to hit multiple targets, their initial target must always be the target with the highest difficulty and highest defense (if this is two separate targets, the GM chooses which is the initial target). The initial hit must always be against the initial target. Subsequent hits generated can be allocated to any of the other designated targets. Auto-fire weapons can also activate one Critical Injury for each hit generated on the attack, per the normal rules; the Critical Injury must be applied to the target of the specific hit.",
    },
    source: "core",
  },
  {
    id: "blast",
    name: { fr: "Souffle", en: "Blast" },
    description: {
      fr: "(déclenché) Comme dans le cas d’un lancer de grenade ou d’un tir de lance-roquettes, une arme dotée de l’attribut Souffle peut provoquer une explosion recouvrant une certaine zone. Si l’attaque est réussie et que l’attribut est déclenché, chaque personnage (ami ou ennemi) au contact de la cible initiale subit un coup qui inflige un nombre de points de dégâts égal à la valeur de l’attribut Souffle, plus un nombre de points de dégâts égal au total de succès obtenus lors du test. Si l’endroit est confiné, le MJ peut décider que tous ceux qui se trouvent dans la pièce sont touchés. Si l’attribut n’est pas activé, l’explosion a lieu, mais seule la cible initiale est touchée. Cela peut être dû à la malchance, à la maladresse du tireur ou au fait que toutes les autres cibles potentielles se sont rapidement mises à couvert. Si le personnage qui manie l’arme rate son attaque, il peut tout de même déclencher l’attribut en dépensant trois avantages. Dans ce cas, la cible initiale et toutes les cibles au contact de la cible initiale subissent un coup qui inflige un nombre de points de dégâts égal à la valeur de l’attribut Souffle de l’arme.",
      en: "(Active) The weapon has a large spread, an explosive blast, or a similar area of effect, like a detonated grenade or a warhead fired from a missile launcher. If the attack is successful and Blast activates, each character (friend or foe) engaged with the original target suffers a hit dealing damage equal to the Blast quality’s rating, plus damage equal to the total successes scored on the check. In a relatively small and enclosed area, the Game Master might decide that everyone in the room suffers damage. If the Blast quality doesn’t activate, the ordnance still detonates, but bad luck or poor aim on the part of the firer (or quick reactions on the part of the targets) means the explosion may not catch anyone else in its radius. However, the user may also trigger Blast if the attack misses by spending three advantages. In this case, the original target and every target engaged with the original target suffers a hit dealing damage equal to the Blast rating of the weapon.",
    },
    source: "core",
  },
  {
    id: "breach",
    name: { fr: "Brèche", en: "Breach" },
    description: {
      fr: "(passif) Les attaques portées à l’aide d’armes dotées de l’attribut Brèche traversent les armures et les blindages les plus résistants. Le plus souvent, elles sont l’apanage des armes lourdes ou montées sur des véhicules. Les coups portés par les armes dotées de l’attribut Brèche ignorent 1 point d’armure du véhicule multiplié par sa valeur de Brèche (et donc 10 points d’encaissement multipliés par sa valeur de Brèche).",
      en: "(Passive) Weapons with Breach burn through the toughest armor; they are often heavy weapons or weapons mounted on some sort of vehicle. Hits from weapons with the Breach quality ignore one point of vehicle armor for every rating of Breach (meaning they also ignore 10 soak for every rating of Breach).",
    },
    source: "core",
  },
  {
    id: "burn",
    name: { fr: "Incendiaire", en: "Burn" },
    description: {
      fr: "(déclenché) Les armes incendiaires infligent des dégâts sur la durée. Quand l’attribut Incendiaire est déclenché, la cible touchée par l’attaque continue de subir les dégâts de base de l’arme à chaque round pendant un nombre de rounds égal à la valeur de l’attribut Incendiaire de l’arme. Les dégâts sont infligés au début de chacun des tours de la cible. La victime d’une arme incendiaire peut essayer de limiter les dégâts en effectuant une action pour se rouler par terre et étouffer les flammes. Pour ce faire, elle doit réussir un test de Coordination. Si le sol est dur, comme celui d’un bâtiment, il s’agit d’un test de Coordination Moyen (deux dés de difficulté). Si le sol est meuble, comme de l’herbe, il s’agit d’un test de Coordination Facile (un dé de difficulté). Sauter dans l’eau met immédiatement un terme aux dégâts. Dans les cas présentés précédemment, on considère que les flammes résultent d’une simple combustion. Elles sont impossibles à étouffer si elles sont d’origine chimique.",
      en: "(Active) Weapons with Burn inflict damage over time. When Burn is triggered, one target hit by the attack continues to suffer the weapon’s base damage each round for a number of rounds equal to the weapon’s Burn rating. Apply damage at the start of each of the target’s turns. If multiple targets suffer hits from a weapon with Burn, the quality may be triggered multiple times, affecting a different target each time. A victim might be able to stop the damage by performing an action to roll around and make a Coordination check. The difficulty is Average (two difficulty dice) on hard surfaces such as the floor of a building, or an Easy (one difficulty die) on grass or soft ground. Jumping into a body of water stops the damage immediately. Both situations assume the flame is from actual combustion rather than a chemical reaction. With the latter, there is usually little the victim can do.",
    },
    source: "core",
  },
  {
    id: "concussive",
    name: { fr: "Choc", en: "Concussive" },
    description: {
      fr: "(déclenché) Les attaques dotées de l’attribut Choc peuvent infliger des commotions. Ceux qui goûtent à leur puissance d’impact et à leurs terribles ondes de choc sont tout juste capables de rester debout. Quand l’attribut Choc est déclenché, une cible touchée est sonnée (voir page 114) pour un nombre de rounds égal à la valeur de Choc de l’arme. Une cible sonnée ne peut pas entreprendre d’action. Si plusieurs cibles sont touchées, l’attribut peut être déclenché à plusieurs reprises et affecter une cible différente à chaque fois.",
      en: "(Active) The weapon’s attack can leave the target shell-shocked from mighty blows or punishing shock waves, unable to perform any but the most basic actions. When Concussive is triggered, one target hit by the attack is staggered (see page 114) for a number of rounds equal to the weapon’s Concussive rating. A staggered target cannot perform actions. If multiple targets suffer hits from a weapon with Concussive, the quality may be triggered multiple times, affecting a different target each time.",
    },
    source: "core",
  },
  {
    id: "cumbersome",
    name: { fr: "Encombrant", en: "Cumbersome" },
    description: {
      fr: "(passif) Une arme encombrante est imposante, difficile à manipuler, gênante ou très lourde. Pour manier un tel équipement, il faut avoir une Vigueur supérieure ou égale à la valeur de l’attribut. Pour chaque point de Vigueur manquant, le personnage doit ajouter 1 dé de difficulté à tous les tests effectués pour se servir de cette arme.",
      en: "(Passive) A Cumbersome weapon is large, unwieldy, awkward, or heavy. To wield a Cumbersome weapon properly, the character needs a Brawn characteristic equal to or greater than the weapon’s Cumbersome rating. For each point of Brawn by which the character is deficient, they must increase the difficulty of all checks made while using the weapon by one.",
    },
    source: "core",
  },
  {
    id: "defensive",
    name: { fr: "Parade", en: "Defensive" },
    description: {
      fr: "(passif) Un objet doté de l’attribut Parade augmente la défense au Corps à corps de son utilisateur d’un nombre de points égal à la valeur de l’attribut Parade.",
      en: "(Passive) An item with the Defensive quality increases the user’s melee defense by its Defensive rating.",
    },
    source: "core",
  },
  {
    id: "deflection",
    name: { fr: "Déflexion", en: "Deflection" },
    description: {
      fr: "(passif) Les objets dotés de cet attribut sont très efficaces contre les projectiles. Les personnages qui les utilisent augmentent leur défense contre les attaques à Distance d’un nombre de points égal à la valeur de l’attribut.",
      en: "(Passive) An item with the Deflection quality increases the user’s ranged defense by its Deflection rating.",
    },
    source: "core",
  },
  {
    id: "disorient",
    name: { fr: "Désorientation", en: "Disorient" },
    description: {
      fr: "(déclenché) Une arme dotée de cet attribut peut hébéter ses victimes. Lorsque l’effet est déclenché, la victime de l’attaque est désorientée (voir page 114) pendant un nombre de rounds égal à la valeur de l’attribut de l’arme. Un personnage subissant cet effet ajoute un dé de malus à tous les tests de compétence qu’il effectue. Si plusieurs cibles sont touchées par une arme dotée de Désorientation, l’attribut peut être déclenché à plusieurs reprises et affecter une cible différente à chaque fois.",
      en: "(Active) A weapon with Disorient can daze an opponent. When Disorient is triggered, one target hit by the attack is disoriented (see page 114) for a number of rounds equal to the weapon’s Disorient rating. A disoriented target adds a setback die to all skill checks they perform. If multiple targets suffer hits from a weapon with Disorient, the quality may be triggered multiple times, affecting a different target each time.",
    },
    source: "core",
  },
  {
    id: "ensnare",
    name: { fr: "Enchevêtrement", en: "Ensnare" },
    description: {
      fr: "(déclenché) Une arme dotée de cet attribut est capable d’enchevêtrer ses victimes et de réduire leur mobilité. Lorsque l’attribut Enchevêtrement est déclenché, la cible touchée par l’attaque est immobilisée (voir page 114) pendant un nombre de rounds égal à la valeur de l’attribut Enchevêtrement de l’arme. Une cible immobilisée ne peut pas accomplir de manœuvre. Si plusieurs cibles sont touchées, l’attribut peut être déclenché à plusieurs reprises et affecter une cible différente à chaque fois. Durant son tour, une cible Enchevêtrée peut effectuer un test d’Athlétisme Difficile (trois dés de difficulté) pour tenter de se libérer.",
      en: "(Active) A weapon with Ensnare binds a foe and restricts their movements. When Ensnare is triggered, one target hit by the attack becomes immobilized (see page 114) for a number of rounds equal to the weapon’s Ensnare rating. An immobilized target cannot perform maneuvers. If multiple targets suffer hits from a weapon with Ensnare, the quality may be triggered multiple times, affecting a different target each time. An Ensnared target may perform an action to attempt a Hard (three difficulty dice) Athletics check on their turn to break free from the effect.",
    },
    source: "core",
  },
  {
    id: "guided",
    name: { fr: "Projectile guidé", en: "Guided" },
    description: {
      fr: "(déclenché) Une arme dotée de l’attribut Projectile guidé peut traquer sa cible. Cet attribut ne peut être déclenché que si l’attaque échoue. Si l’attribut est déclenché, le tireur effectue un test de combat Moyen (deux dés de difficulté) à la fin du round (une broutille hors tour). Au lieu de lancer sa réserve habituelle, le joueur ajoute un nombre de dés de difficulté égal à la valeur de l’attribut Projectile guidé de l’arme. En cas de succès, le projectile trouve sa cible et l’attaque est résolue normalement. Il faut dépenser trois avantages pour activer cet attribut (sauf indication contraire dans le profil de l’arme). Celui-ci peut être activé pour n’importe quel test de combat subséquent, pour représenter le fait que le Projectile guidé continue de poursuivre sa cible.",
      en: "(Active) A weapon with the Guided quality can track opponents. The Guided quality can only be triggered if an attack misses. If Guided is triggered, the controlling character may make a combat check at the end of the round as an out-of-turn incidental. The difficulty of this combat check is Average (two difficulty dice); instead of building the ability of the pool normally, add difficulty dice equal to the weapon’s Guided rating. If the check is successful, the weapon strikes the target, and the attack is resolved normally. Guided requires three advantages to activate, unless otherwise specified in the weapon’s description. The Guided quality can activate on any subsequent combat check it makes, representing the projectile continuing to track the target.",
    },
    source: "core",
  },
  {
    id: "inaccurate",
    name: { fr: "Imprécis", en: "Inaccurate" },
    description: {
      fr: "(passif) Les armes Imprécises sont moins susceptibles de toucher leurs cibles. Quand le personnage effectue une attaque avec une arme Imprécise, le joueur ajoute au test un nombre de dés de malus égal à la valeur de l’attribut Imprécis.",
      en: "(Passive) Inaccurate weapons are less likely to be accurate or precise. When making an attack with an Inaccurate weapon, add setback dice to the check equal to the Inaccurate rating.",
    },
    source: "core",
  },
  {
    id: "inferior",
    name: { fr: "Mauvaise qualité", en: "Inferior" },
    description: {
      fr: "(passif) Les objets de mauvaise qualité brillent par leur fabrication douteuse. Les personnages qui les manient rajoutent automatiquement une menace au résultat de tous leurs tests d’attaque.",
      en: "(Passive) An Inferior item is a lackluster example of its kind, representing shoddy and poor craftsmanship. An Inferior item generates automatic threat on all checks related to its use.",
    },
    source: "core",
  },
  {
    id: "knockdown",
    name: { fr: "Renversement", en: "Knockdown" },
    description: {
      fr: "(déclenché) Lorsque l’attribut Renversement est déclenché, une cible touchée par l’attaque est mise à terre. Si plusieurs cibles sont atteintes, l’attribut peut être déclenché à plusieurs reprises et affecter une cible différente à chaque fois. Sauf indication contraire, il faut dépenser deux avantages plus un avantage supplémentaire par point de gabarit au-delà de 1.",
      en: "(Active) When Knockdown is triggered, one target hit by the attack is knocked prone. If multiple targets suffer hits from a weapon with Knockdown, the quality may be triggered multiple times, affecting a different target each time. Unless specified otherwise, Knockdown requires two advantages to trigger, plus one additional advantage per silhouette of the target beyond 1.",
    },
    source: "core",
  },
  {
    id: "limited-ammo",
    name: { fr: "Munitions limitées", en: "Limited Ammo" },
    description: {
      fr: "(passif) Certaines armes utilisent des munitions complexes, massives ou onéreuses. D’autres sont tout simplement à usage unique, comme les grenades. Dans les deux cas, elles ne peuvent être utilisées que pour porter un nombre d’attaques égal à la valeur de l’attribut avant de devoir être rechargées au prix d’une manœuvre. Par ailleurs, chaque tir utilise une de ces munitions qui, une fois épuisées, doivent être obtenues avant que l’arme ne puisse être réutilisée. Cette mécanique de jeu s’applique aussi aux grenades et aux autres armes à « usage unique » dotées de l’attribut Munitions limitées 1 (dans ce cas, le personnage ne la recharge pas, mais en prend une autre).",
      en: "(Passive) Some weapons fire particularly large or complex projectiles that cost lots of money. Other weapons are expendable weapons like grenades that, once used, are destroyed. A weapon with the Limited Ammo quality may be used to make a number of attacks equal to its Limited Ammo rating before it must be reloaded with a maneuver. In addition, each shot expends one of a limited number of rounds of ammo; more ammo must be purchased or obtained before anyone fires the weapon again. This also applies to grenades and other “one-use” weapons that have the Limited Ammo 1 quality (here, your character is not “reloading” the grenade, but drawing another to use—mechanically, they are equivalent).",
    },
    source: "core",
  },
  {
    id: "linked",
    name: { fr: "Jumelé", en: "Linked" },
    description: {
      fr: "(déclenché) Certaines armes sont conçues pour tirer de concert sur une même cible (les tourelles munies de plusieurs canons constituent un bon exemple). Lorsque un personnage fait feu avec une arme dotée de l’attribut Jumelé et que l’attaque est réussie, l’arme inflige un premier coup. Le tireur peut ensuite infliger des coups supplémentaires en dépensant deux avantages par tir additionnel. Le nombre de coups maximum est égal à la valeur de l’attribut de l’arme. Les coups supplémentaires des armes jumelées ne peuvent frapper que la cible initiale. Ils infligent tous les dégâts de base de l’arme modifiée en y ajoutant le nombre de succès obtenus au test.",
      en: "(Active) Some weapons are designed to fire together at the same target (turrets housing multiple guns are a good example of this). When a character fires a linked weapon, on a successful attack, the weapon deals one hit. The wielder may spend two advantages to gain an additional hit, and may do so a number of times equal to the weapon’s Linked rating. Additional hits from the Linked weapon may only be applied against the original target. Each hit deals the weapon’s base damage plus damage equal to the successes scored on the check.",
    },
    source: "core",
  },
  {
    id: "pierce",
    name: { fr: "Perforant", en: "Pierce" },
    description: {
      fr: "(passif) N’importe quel coup porté avec une arme dotée de l’attribut Perforant ignore un nombre de points d’encaissement égal à la valeur de cet attribut pour l’arme. Si la valeur de l’attribut de l’arme est supérieure au niveau d’encaissement de sa cible, l’arme l’ignore entièrement. Exemple : si l’attribut Perforant est de 3 et l’encaissement de la cible de 2, l’attaque ignore les deux points d’encaissement et le point en surplus ne sert à rien.",
      en: "(Passive) Any hits from this weapon ignore a number of points point of soak equal to the weapon’s Pierce rating. If the weapon has more ranks of Pierce than the target’s total soak, it completely ignores the target’s soak. For example, Pierce 3 against a soak of 2 ignores two points of soak, but the extra point of Pierce has no further effect.",
    },
    source: "core",
  },
  {
    id: "prepare",
    name: { fr: "Déploiement", en: "Prepare" },
    description: {
      fr: "(passif) Les objets dotés de l’attribut Déploiement nécessitent du temps pour être mis en place avant de fonctionner. Les personnages qui les manient doivent effectuer un nombre de manœuvres Préparer égal à la valeur de l’attribut Déploiement de l’objet avant de pouvoir l’utiliser (si l’objet est une arme, l’« utiliser » consistera à attaquer avec). Si le MJ le souhaite, se déplacer ou être mis à terre avec l’objet, ainsi que toute autre perturbation, peut requérir des manœuvres Préparer supplémentaires avant utilisation.",
      en: "(Passive) Items with this quality require time to set up before being used. The user must perform a number of preparation maneuvers equal to the item’s Prepare rating before using the item (if the item is a weapon, “using” it would be making attacks with the weapon). At your GM’s discretion, moving with the item, being knocked prone with the item, or other disruptions may require the user to perform the preparation maneuvers again before using the item.",
    },
    source: "core",
  },
  {
    id: "reinforced",
    name: { fr: "Résistance accrue", en: "Reinforced" },
    description: {
      fr: "(passif) Les armes et les objets dotés de l’attribut Résistance accrue sont immunisés contre Briseur. Les armures dotées de cet attribut protègent la valeur d’encaissement de leur porteur contre Perforant et Brèche.",
      en: "(Passive) Weapons or items with the Reinforced quality are immune to the Sunder quality. Armor with the Reinforced quality make the wearer’s soak immune to the Pierce and Breach qualities.",
    },
    source: "core",
  },
  {
    id: "slow-firing",
    name: { fr: "Cadence lente", en: "Slow-Firing" },
    description: {
      fr: "(passif) Bien que ces armes soient incroyablement puissantes, elles ont besoin de temps pour refroidir ou être rechargées entre chaque tir. La valeur de l’attribut Cadence lente de l’arme correspond au nombre de rounds pendant lequel il est nécessaire d’attendre avant de pouvoir faire feu à nouveau. Par exemple, après avoir attaqué avec un canon laser doté de l’attribut Cadence lente 2, il faut attendre deux rounds avant de pouvoir faire feu de nouveau.",
      en: "(Passive) Slow-Firing weapons tend to deal incredible damage, but need time to recharge or cool down between shots. A weapon’s Slow-Firing rating dictates the number of rounds that must pass before the weapon can be fired again after attacking. For example, a heavy laser cannon with Slow-Firing 2 must wait two rounds after being fired before it can be fired again.",
    },
    source: "core",
  },
  {
    id: "stun",
    name: { fr: "Étourdissement", en: "Stun" },
    description: {
      fr: "(passif) Une arme dotée de l’attribut Étourdissement peut infliger du stress à sa cible. Lorsque cet attribut est déclenché, il inflige un nombre point de stress égal à la valeur de l’attribut Étourdissement de l’arme. Comme il s’agit de stress et non de dégâts de stress, ces dégâts ne sont pas réduits par la valeur d’encaissement de la cible.",
      en: "(Active) A weapon with Stun can deal strain to the target. When the Stun quality is activated, it inflicts strain equal to the weapon’s Stun rating. Since this is strain, and not strain damage, it is not reduced by the target’s soak.",
    },
    source: "core",
  },
  {
    id: "stun-damage",
    name: { fr: "Dégâts étourdissants", en: "Stun Damage" },
    description: {
      fr: "(passif) Une arme dotée de l’attribut Dégâts étourdissants ne peut qu’infliger des dégâts de stress à sa cible (les dégâts sont appliqués au seuil de stress de la cible). Comme il s’agit de dégâts de stress, et non de stress, ils sont toujours réduits par la valeur d’encaissement de la cible.",
      en: "(Passive) A weapon with this quality can only deal strain damage (damage applied to the target’s strain threshold). Because this is strain damage, not strain, it is still reduced by a target’s soak.",
    },
    source: "core",
  },
  {
    id: "sunder",
    name: { fr: "Briseur", en: "Sunder" },
    description: {
      fr: "(déclenché) Quand l’attribut Briseur est déclenché, l’assaillant choisit un des objets les plus exposés de sa cible (comme une arme, un bouclier ou quelque chose qui pend à sa ceinture) et l’endommage d’un cran. L’objet peut passer d’intact à endommagé légèrement, d’endommagé légèrement à endommagé modérément et d’endommagé modérément à endommagé gravement. Un objet gravement endommagé qui subit une nouvelle fois les effets de l’attribut Briseur est détruit. Il faut dépenser un avantage pour activer l’attribut Briseur. Celui-ci peut être déclenché plusieurs fois au cours de la même attaque, mais chaque activation doit être appliquée au même objet, ce qui peut permettre de le briser en un unique round.",
      en: "(Active) When activating Sunder, the attacker chooses one item openly wielded by the target (such as a weapon, shield, or item on a belt). That item is damaged one step: to minor if undamaged, from minor to moderate, or from moderate to major. If an item already suffering major damage is the target of a successful Sunder, it is destroyed. Sunder requires one advantage to activate, and may be activated even if the attack is unsuccessful. Sunder may be activated multiple times in the same attack, but each activation must be applied to the same item, potentially taking it from undamaged to destroyed in a single attack.",
    },
    source: "core",
  },
  {
    id: "superior",
    name: { fr: "Bonne qualité", en: "Superior" },
    description: {
      fr: "(passif) Les objets de bonne qualité sont des pièces superbes. Les personnages qui manient une arme de bonne qualité rajoutent automatiquement un avantage à tous les tests en lien avec son utilisation.",
      en: "(Passive) A Superior item is a sterling example of its kind, representing masterful craftsmanship. A Superior item generates automatic advantage on all checks related to its use.",
    },
    source: "core",
  },
  {
    id: "tractor",
    name: { fr: "Tracteur", en: "Tractor" },
    description: {
      fr: "(passif) Certaines armes ne tirent ni laser ni décharges ioniques. Elles projettent plutôt des faisceaux d’énergie électromagnétique. Les rayons tracteurs, relativement inoffensifs, sont conçus pour immobiliser les vaisseaux dans l’espace. Pour utiliser un rayon tracteur, il est nécessaire d’effectuer un test d’attaque avec la compétence appropriée et d’appliquer tous les modificateurs habituels. Lorsque le tir atteint sa cible, elle est immobilisée jusqu’à ce que son pilote réussisse un test de Pilotage d’une difficulté égale à la valeur de l’attribut Tracteur de l’arme. Si la cible est une personne, elle sera immobilisée tant que le rayon sera actif. (Les armes dotées de l’attribut Tracteur n’apparaîtront que les univers de science-fiction, en particulier dans les plus fantaisistes ! Mais les rayons tracteurs sont si fréquents quand ils « existent » que nous avons préféré les inclure ici.)",
      en: "(Passive) Instead of firing searing beams of laser fire or crackling ion discharges, this weapon fires relatively harmless electromagnetic beams that ensnare ships and hold them fast in space. Tractor beams, like all weapons, are fired at their target using the appropriate skill check with all suitable modifiers. Once the weapon hits its target, the target may not move unless its pilot makes a successful Piloting check with a difficulty equal to the tractor beam’s rating. If the target is an individual character, the character is immobilized while the beam is active. (Weapons with the Tractor quality are only going to show up in sci-fi settings, and probably only the more fanciful sci-fi settings! However, they are such a staple in those settings that we included the quality here.)",
    },
    source: "core",
  },
  {
    id: "unwieldy",
    name: { fr: "Difficile à manier", en: "Unwieldy" },
    description: {
      fr: "(passif) Une arme dotée de l’attribut Difficile à manier est une arme particulièrement gênante pour tous ceux qui ne sont pas dotés d’une grande dextérité et d’une bonne coordination. Pour réussir à la manier correctement, le personnage doit avoir une Agilité supérieure ou égale à la valeur de l’attribut. Pour chaque point d’Agilité manquant, il faut ajouter 1 dé de difficulté à tous les tests effectués tant que le personnage utilise cette arme.",
      en: "(Passive) An Unwieldy weapon is a weapon that can be particularly awkward to use for those without impressive dexterity and hand-eye coordination. To wield an Unwieldy weapon properly, the character needs an Agility characteristic equal to or greater than the weapon’s Unwieldy rating. For each point of Agility by which the character is deficient, they must increase the difficulty of all checks made while using the weapon by one.",
    },
    source: "core",
  },
  {
    id: "vicious",
    name: { fr: "Sanguinaire", en: "Vicious" },
    description: {
      fr: "(passif) Quand une attaque avec une arme dotée de l’attribut Sanguinaire provoque une blessure ou un coup critique, le personnage ajoute dix fois la valeur de l’attribut Sanguinaire à son jet de blessure critique. Par exemple, si une arme possède l’attribut Sanguinaire 3, le joueur doit ajouter +30 au résultat de la blessure ou du dégât critique.",
      en: "(Passive) When an attack with this weapon results in a Critical Injury or Hit, the character adds ten times the Vicious rating to the Critical roll. With Vicious 3, for example, you would add +30 to the resulting Critical Injury or Hit result.",
    },
    source: "core",
  },
];
