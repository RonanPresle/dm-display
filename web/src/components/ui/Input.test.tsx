import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { Input } from "./Input";
import { Select } from "./Select";

const themes = ["light", "dark"] as const;
const options = [
  { value: "all", label: "All tiers" },
  { value: "1", label: "Tier 1" },
];

describe.each(themes)('Input and Select under data-theme="%s"', (theme) => {
  const inTheme = (ui: ReactNode) => render(<div data-theme={theme}>{ui}</div>);

  it("labels the input, shows its value and reports edits", () => {
    const onChange = vi.fn<(v: string) => void>();
    inTheme(<Input label="Search" value="orc" onChange={onChange} />);
    const input = screen.getByLabelText("Search");
    expect(input).toHaveValue("orc");
    expect(input).toHaveClass("caret-accent", "focus-visible:border-accent");
    fireEvent.change(input, { target: { value: "orcs" } });
    expect(onChange).toHaveBeenCalledWith("orcs");
  });

  it("labels the select, shows the chosen option and reports changes", () => {
    const onChange = vi.fn<(v: string) => void>();
    inTheme(
      <Select label="Tier" value="1" options={options} onChange={onChange} />,
    );
    const select = screen.getByRole("combobox", { name: "Tier" });
    expect(select).toHaveValue("1");
    expect(select).toHaveClass("border-divider", "focus-visible:border-accent");
    fireEvent.change(select, { target: { value: "all" } });
    expect(onChange).toHaveBeenCalledWith("all");
  });
});

describe("Field label", () => {
  it("keeps a hidden label as the accessible name", () => {
    render(<Input label="Search" hideLabel value="" onChange={() => {}} />);
    expect(screen.getByText("Search")).toHaveClass("sr-only");
    expect(screen.getByRole("textbox", { name: "Search" })).toBeInTheDocument();
  });
});
