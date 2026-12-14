import type { CriticalInjury } from "@dm-display/shared";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ToastContext } from "../hooks/useToast";
import { createRuleLookup } from "../utils/ruleLookup";
import { CombatantCrits, type CombatantCritsProps } from "./CombatantCrits";

const TABLE: CriticalInjury[] = [
  {
    min: 1,
    max: 5,
    name: "Minor Nick",
    description: "The target suffers 1 strain.",
    severity: "easy",
  },
  {
    min: 6,
    max: 10,
    name: "Slowed Down",
    description: "The target acts last.",
    severity: "hard",
  },
];

function setup(overrides: Partial<CombatantCritsProps> = {}) {
  const show = vi.fn<(message: string) => void>();
  const props: CombatantCritsProps = {
    title: "Boss (3)",
    crits: [],
    table: TABLE,
    onAdd: vi.fn<(total: number) => void>(),
    onHeal: vi.fn<(id: string) => void>(),
    ...overrides,
  };
  render(
    <ToastContext value={show}>
      <CombatantCrits {...props} />
    </ToastContext>,
  );
  return { props, show };
}

const typeTotal = (value: string) => {
  fireEvent.click(screen.getByRole("button", { name: "Critique" }));
  fireEvent.change(screen.getByRole("textbox", { name: /Total final/ }), {
    target: { value },
  });
};

describe("CombatantCrits", () => {
  it("adds the crit for a final total with the button, and Toasts its name", () => {
    const { props, show } = setup();
    typeTotal("7");
    fireEvent.click(screen.getByRole("button", { name: "Ajouter" }));
    expect(props.onAdd).toHaveBeenCalledWith(7);
    expect(show).toHaveBeenCalledWith("Boss (3) : Slowed Down");
  });

  it("adds on Enter and uses the last row past the last range", () => {
    const { props, show } = setup();
    typeTotal("250");
    fireEvent.submit(screen.getByRole("textbox", { name: /Total final/ }));
    expect(props.onAdd).toHaveBeenCalledWith(250);
    expect(show).toHaveBeenCalledWith("Boss (3) : Slowed Down");
  });

  it("refuses a total that is not a positive whole number", () => {
    const { props } = setup();
    typeTotal("abc");
    expect(screen.getByRole("button", { name: "Ajouter" })).toBeDisabled();
    fireEvent.submit(screen.getByRole("textbox", { name: /Total final/ }));
    expect(props.onAdd).not.toHaveBeenCalled();
  });

  it("hints the unhealed count", () => {
    setup({
      crits: [
        { id: "a", total: 3 },
        { id: "b", total: 8 },
      ],
    });
    fireEvent.click(screen.getByRole("button", { name: "Critique" }));
    expect(
      screen.getByText("Total final, +10 par critique non soignée (2) inclus"),
    ).toBeVisible();
  });

  it("lists each crit with name, severity and text; Soigner heals at once", () => {
    const { props } = setup({
      crits: [
        { id: "a", total: 3 },
        { id: "b", total: 8 },
      ],
    });
    const items = within(
      screen.getByRole("list", { name: "Blessures critiques" }),
    ).getAllByRole("listitem");
    expect(items[0]).toHaveTextContent("Minor Nick");
    expect(items[0]).toHaveTextContent("Facile");
    expect(items[0]).toHaveTextContent("The target suffers 1 strain.");
    expect(items[1]).toHaveTextContent("Difficile");
    fireEvent.click(
      screen.getByRole("button", { name: "Soigner Slowed Down" }),
    );
    expect(props.onHeal).toHaveBeenCalledWith("b");
  });

  it("keeps a crit with no matching table row visible and healable", () => {
    const { props } = setup({ crits: [{ id: "z", total: 7 }], table: [] });
    const item = within(
      screen.getByRole("list", { name: "Blessures critiques" }),
    ).getByRole("listitem");
    expect(item).toHaveTextContent("Critique inconnue (total 7)");
    fireEvent.click(screen.getByRole("button", { name: /^Soigner/ }));
    expect(props.onHeal).toHaveBeenCalledWith("z");
  });

  it("renders a Reference in a crit text as a rule popover", () => {
    const ruleLookup = createRuleLookup({
      states: {
        type: "states",
        label: "États",
        entries: [{ id: "prone", name: "Prone", description: "Lying down." }],
      },
    });
    setup({
      ruleLookup,
      crits: [{ id: "a", total: 8 }],
      table: [
        {
          min: 1,
          name: "Knocked Down",
          description: "The target is [[states:prone|Prone]].",
          severity: "easy",
        },
      ],
    });
    fireEvent.click(screen.getByRole("button", { name: "Prone" }));
    expect(screen.getByRole("dialog", { name: "Prone" })).toHaveTextContent(
      "Lying down.",
    );
  });

  it("on a Minion group drops one member with a Toast, with no field or table", () => {
    const onMinion = vi.fn<() => void>();
    const { props, show } = setup({ minion: true, table: [], onMinion });
    fireEvent.click(screen.getByRole("button", { name: "Critique" }));
    expect(onMinion).toHaveBeenCalledTimes(1);
    expect(props.onAdd).not.toHaveBeenCalled();
    expect(show).toHaveBeenCalledWith("Boss (3) : un sbire tombe");
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("shows Critique due when due, and still opens the field", () => {
    setup({ due: true });
    expect(screen.queryByRole("button", { name: "Critique" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Critique due" }));
    expect(screen.getByRole("textbox", { name: /Total final/ })).toBeVisible();
  });

  it("disables Critique with a tooltip when the table is missing", () => {
    setup({ table: [] });
    const button = screen.getByRole("button", { name: "Critique" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("title", expect.stringMatching(/table/));
  });
});
