import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  COMBATANT_COLORS,
  type Combatant,
  type CombatantColor,
} from "../utils/combatState";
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
    const dec = screen.getByRole("button", { name: "Diminuer les blessures" });
    const inc = screen.getByRole("button", { name: "Augmenter les blessures" });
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
    const input = screen.getByRole("spinbutton", { name: "Blessures" });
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
    expect(screen.queryByRole("spinbutton", { name: "Stress" })).toBeNull();
    rerender(
      <CombatantCard
        {...props}
        combatant={{ ...BASE, strain: 2, strainThreshold: 10 }}
      />,
    );
    expect(screen.getByText("/ 10")).toBeVisible();
    fireEvent.click(
      screen.getByRole("button", { name: "Augmenter le stress" }),
    );
    expect(props.onStrainChange).toHaveBeenCalledWith(3);
  });

  it("renders token color swatches and notifies onColorChange", () => {
    const { props, rerender } = renderCard({ color: null });
    const group = screen.getByRole("group", { name: "Couleur du jeton" });
    expect(within(group).getAllByRole("button")).toHaveLength(
      COMBATANT_COLORS.length + 1,
    );
    const noColor = within(group).getByRole("button", {
      name: "Aucune couleur",
    });
    const sky = within(group).getByRole("button", { name: "Ciel" });
    expect(noColor).toHaveAttribute("aria-pressed", "true");
    expect(sky).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(sky);
    expect(props.onColorChange).toHaveBeenCalledWith("sky");

    rerender(
      <CombatantCard {...props} combatant={{ ...BASE, color: "sky" }} />,
    );
    expect(within(group).getByRole("button", { name: "Ciel" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.click(noColor);
    expect(props.onColorChange).toHaveBeenCalledWith(null);
  });

  it("shows color indicator dot and data-color attribute only when color is set", () => {
    const { props, rerender } = renderCard({ color: null });
    const article = screen.getByRole("article");
    expect(article).not.toHaveAttribute("data-color");
    expect(article.querySelector('[aria-hidden="true"]')).toBeNull();

    rerender(
      <CombatantCard {...props} combatant={{ ...BASE, color: "emerald" }} />,
    );
    expect(article).toHaveAttribute("data-color", "emerald");
    const dot = article.querySelector('[aria-hidden="true"]');
    expect(dot).not.toBeNull();
    expect(dot).toHaveClass("bg-emerald-500");
  });

  it("marks card incapacitated with rose styling while keeping controls enabled", () => {
    const { props, rerender } = renderCard({ wounds: 5, woundThreshold: 5 });
    const article = screen.getByRole("article");
    expect(article).toHaveAttribute("data-incapacitated", "false");
    expect(article).toHaveClass("border-slate-800", "bg-slate-900/80");

    rerender(
      <CombatantCard
        {...props}
        combatant={{ ...BASE, wounds: 6, woundThreshold: 5 }}
      />,
    );
    expect(article).toHaveAttribute("data-incapacitated", "true");
    expect(article).toHaveClass(
      "border-rose-700/70",
      "bg-rose-950/20",
      "opacity-80",
    );
    const dec = screen.getByRole("button", { name: "Diminuer les blessures" });
    expect(dec).toBeEnabled();
    fireEvent.click(dec);
    expect(props.onWoundsChange).toHaveBeenCalledWith(5);
  });

  it("shows incapacitated badge and strikes through title when incapacitated", () => {
    const { props, rerender } = renderCard({ strain: 10, strainThreshold: 10 });
    expect(screen.queryByText("Hors de combat")).toBeNull();
    expect(screen.getByRole("heading")).not.toHaveClass("line-through");

    rerender(
      <CombatantCard
        {...props}
        combatant={{ ...BASE, strain: 11, strainThreshold: 10 }}
      />,
    );
    expect(screen.getByText("Hors de combat")).toBeVisible();
    expect(screen.getByRole("heading")).toHaveClass(
      "line-through",
      "text-slate-400",
    );
  });

  it("calls onRemove when clicking the remove button", () => {
    const { props } = renderCard();
    fireEvent.click(
      screen.getByRole("button", { name: "Retirer City Guard #2" }),
    );
    expect(props.onRemove).toHaveBeenCalledTimes(1);
  });

  it("renders selectable title button and highlights card when selected", () => {
    const onSelect = vi.fn<() => void>();
    const { props, rerender } = renderCard({}, { onSelect, selected: false });
    const article = screen.getByRole("article");
    const heading = screen.getByRole("heading", { name: "City Guard #2" });
    const titleBtn = within(heading).getByRole("button", {
      name: "City Guard #2",
    });
    expect(titleBtn).toHaveAttribute("aria-pressed", "false");
    expect(article).not.toHaveClass("ring-2");
    fireEvent.click(titleBtn);
    expect(onSelect).toHaveBeenCalledTimes(1);

    rerender(<CombatantCard {...props} selected />);
    expect(titleBtn).toHaveAttribute("aria-pressed", "true");
    expect(article).toHaveClass("ring-2", "ring-amber-400/70");
  });
});
