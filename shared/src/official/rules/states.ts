import type { OfficialRule } from "../types.ts";

/**
 * Core Rulebook states (“Other Ongoing Status Effects”, p. 114 of the English
 * edition, p. 114 of the French one). Dice glyphs are written as words.
 */
export const OFFICIAL_STATES: readonly OfficialRule[] = [
  {
    id: "staggered",
    name: { fr: "Sonné", en: "Staggered" },
    description: {
      fr: "Un personnage sonné ne peut pas effectuer d’action (ni dégrader une action en manœuvre). La plupart des effets qui sonnent un personnage ont une durée établie. Si tel n’est pas le cas, l’effet persiste jusqu’à la fin du prochain tour de la cible. Quand un personnage est sonné plusieurs fois, la durée des effets se cumule, sans toutefois se prolonger au-delà de la rencontre en cours.",
      en: "A staggered character cannot perform actions (including downgrading actions to maneuvers). Most effects that stagger a character last for a set duration. If a set duration is not specified, the staggered effect lasts until the end of the character’s next turn. If a character is staggered multiple times, each instance increases the total duration of the effect by the instance’s specified duration, but may not increase the total duration beyond the scope of the present encounter.",
    },
    source: "core",
  },
  {
    id: "immobilized",
    name: { fr: "Immobilisé", en: "Immobilized" },
    description: {
      fr: "Un personnage immobilisé ne peut pas effectuer de manœuvre (y compris en dépensant du stress ou un avantage). La plupart des effets qui immobilisent ont une durée établie. Si tel n’est pas le cas, l’immobilisation persiste jusqu’à la fin du prochain tour du personnage. Quand un personnage est immobilisé plusieurs fois, la durée des effets se cumule, sans toutefois se prolonger au-delà de la rencontre en cours.",
      en: "An immobilized character cannot perform maneuvers (including maneuvers purchased via strain or by spending advantage). Most effects that immobilize a character last for a set duration. If a set duration is not specified, immobilization lasts until the end of the character’s next turn. If a character is immobilized multiple times, each instance increases the total duration of the effect by the instance’s specified duration, but may not increase the total duration beyond the scope of the present encounter.",
    },
    source: "core",
  },
  {
    id: "disoriented",
    name: { fr: "Désorienté", en: "Disoriented" },
    description: {
      fr: "Un personnage désorienté ajoute un dé de malus à tous ses tests. La plupart des effets qui désorientent ont une durée établie. Si tel n’est pas le cas, la désorientation persiste jusqu’à la fin du prochain tour du personnage. Quand un personnage est désorienté plusieurs fois, la durée des effets se cumule, sans toutefois se prolonger au-delà de la rencontre en cours.",
      en: "A disoriented character adds a setback die to all checks they make. Most effects that disorient a character last for a set duration. If a set duration is not specified, disorientation lasts until the end of the character’s next turn. If a character is disoriented multiple times, each instance increases the total duration of the effect by the instance’s specified duration, but may not increase the total duration beyond the scope of the present encounter.",
    },
    source: "core",
  },
];
