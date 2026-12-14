import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { NpcAddControl } from "../hooks/useNpcAddToCombat";
import { NpcAddForm } from "./NpcAddForm";

const control = (o: Partial<NpcAddControl> = {}) => ({
  value: "1",
  added: null,
  valid: true,
  onChange: vi.fn<(value: string) => void>(),
  onAdd: vi.fn<() => void>(),
  ...o,
});

describe("NpcAddForm", () => {
  it("bounds the quantity from 1 to 20 and reports typing and submit", () => {
    const c = control();
    render(<NpcAddForm name="Garde" control={c} variant="card" />);
    const qty = screen.getByRole("spinbutton", { name: "Quantité pour Garde" });
    expect(qty).toHaveAttribute("min", "1");
    expect(qty).toHaveAttribute("max", "20");
    fireEvent.change(qty, { target: { value: "4" } });
    expect(c.onChange).toHaveBeenCalledWith("4");
    fireEvent.click(screen.getByRole("button", { name: "Au combat" }));
    expect(c.onAdd).toHaveBeenCalledOnce();
  });

  it("disables Au combat and ignores submit when the quantity is invalid", () => {
    const c = control({ value: "21", valid: false });
    render(<NpcAddForm name="Garde" control={c} variant="sheet" />);
    const btn = screen.getByRole("button", { name: "Au combat" });
    expect(btn).toBeDisabled();
    fireEvent.submit(btn.closest("form")!);
    expect(c.onAdd).not.toHaveBeenCalled();
  });

  it("shows the inline feedback while an add is flashing", () => {
    render(
      <NpcAddForm
        name="Garde"
        control={control({ added: 3 })}
        variant="card"
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Ajouté au combat ×3");
  });
});
