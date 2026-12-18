import type { CSSProperties } from "react";
import type { CombatantColor } from "../utils/combatState";

/** The canvas Token palette (TOKEN_COLORS), the same hex in both themes. */
export const TOKEN_HEX: Record<CombatantColor, string> = {
  orange: "#f07c12",
  purple: "#8a3fd1",
  green: "#2a9d3f",
  yellow: "#f2c418",
  pink: "#ec5fa8",
  white: "#f7f7f7",
  blue: "#1f5fd6",
  brown: "#7a4a24",
};

/** Dark digits on the light swatches, where the canvas white would vanish. */
const LIGHT: ReadonlySet<CombatantColor> = new Set(["white", "yellow"]);

/** A Token disc's fill, digit and ring: dashed and empty when it has no colour. */
export function tokenStyle(color: CombatantColor | null): CSSProperties {
  if (color === null)
    return {
      background: "transparent",
      color: "var(--color-text)",
      border: "1.5px dashed var(--color-neutral-600)",
    };
  return {
    background: TOKEN_HEX[color],
    color: LIGHT.has(color) ? "#201f1d" : "#fff",
    border: "1px solid rgb(128 128 128 / 0.6)",
  };
}
