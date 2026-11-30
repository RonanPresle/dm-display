import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { Combatant } from "../utils/combatState";
import { CombatantCard, type CombatantCardProps } from "./CombatantCard";

const BASE: Combatant = {
  id: "c1",
  npcId: "eldoria/guard",
  name: "City Guard",
  type: "minion",
  woundThreshold: 5,
  instanceNumber: 2,
  wounds: 0,
  strain: 0,
  color: null,
};

function renderCard(
  overrides: Partial<Combatant> = {},
  handlers: Partial<Omit<CombatantCardProps, "combatant">> = {},
) {
  const props: CombatantCardProps = {
    combatant: { ...BASE, ...overrides },
    onWoundsChange: vi.fn(),
    onStrainChange: vi.fn(),
    onColorChange: vi.fn(),
    onRemove: vi.fn(),
    ...handlers,
  };
  return { ...render(<CombatantCard {...props} />), props };
}

describe("CombatantCard", () => {
  it("renders combatant name with instance number", () => {
    renderCard();
    expect(screen.getByRole("article")).toHaveTextContent("City Guard #2");
  });
});
