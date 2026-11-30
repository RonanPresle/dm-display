import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { Combatant, CombatantColor } from "../utils/combatState";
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
    onWoundsChange: vi.fn<(wounds: number) => void>(),
    onStrainChange: vi.fn<(strain: number) => void>(),
    onColorChange: vi.fn<(color: CombatantColor | null) => void>(),
    onRemove: vi.fn<() => void>(),
    ...handlers,
  };
  return { ...render(<CombatantCard {...props} />), props };
}

describe("CombatantCard", () => {
  it("renders combatant name with instance number", () => {
    renderCard();
    expect(screen.getByRole("article")).toHaveTextContent("City Guard #2");
  });

  it("displays wounds and adjusts them with + and - buttons", () => {
    const { props, rerender } = renderCard({ wounds: 0, woundThreshold: 5 });
    const dec = screen.getByRole("button", { name: "Decrease Wounds" });
    const inc = screen.getByRole("button", { name: "Increase Wounds" });
    expect(dec).toBeDisabled();
    expect(screen.getByText("/ 5")).toBeVisible();
    fireEvent.click(inc);
    expect(props.onWoundsChange).toHaveBeenCalledWith(1);
    rerender(<CombatantCard {...props} combatant={{ ...BASE, wounds: 3 }} />);
    expect(dec).toBeEnabled();
    fireEvent.click(dec);
    expect(props.onWoundsChange).toHaveBeenCalledWith(2);
  });

  it("accepts direct non-negative integer input and allows clearing before blur", () => {
    const { props } = renderCard({ wounds: 1 });
    const input = screen.getByRole("spinbutton", { name: "Wounds" });
    expect(input).toHaveValue(1);
    fireEvent.change(input, { target: { value: "" } });
    expect(input).toHaveValue(null);
    fireEvent.blur(input);
    expect(input).toHaveValue(1);
    fireEvent.change(input, { target: { value: "4" } });
    expect(props.onWoundsChange).toHaveBeenLastCalledWith(4);
    fireEvent.change(input, { target: { value: "-2" } });
    fireEvent.change(input, { target: { value: "1.5" } });
    expect(props.onWoundsChange).toHaveBeenCalledTimes(1);
  });

  it("renders strain tracker only when strainThreshold is defined", () => {
    const { props, rerender } = renderCard();
    expect(screen.queryByRole("spinbutton", { name: "Strain" })).toBeNull();
    rerender(
      <CombatantCard
        {...props}
        combatant={{ ...BASE, strain: 2, strainThreshold: 10 }}
      />,
    );
    expect(screen.getByText("/ 10")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Increase Strain" }));
    expect(props.onStrainChange).toHaveBeenCalledWith(3);
  });
});
