import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LanguageContext } from "../../i18n/useCatalog";
import { FilterBar, type FilterBarProps } from "./FilterBar";

const setup = (over: Partial<FilterBarProps> = {}) => {
  const onSearchChange = vi.fn<(v: string) => void>();
  const onClear = vi.fn<() => void>();
  const props: FilterBarProps = {
    title: "PNJ",
    search: {
      name: "npcs",
      label: "Rechercher des PNJ",
      placeholder: "Nom…",
      value: "",
      onChange: onSearchChange,
    },
    filtered: false,
    onClear,
    count: "7 PNJ",
    ...over,
  };
  const { unmount } = render(<FilterBar {...props} />);
  return { onSearchChange, onClear, unmount };
};

describe("FilterBar", () => {
  it("shows the title, the search and the count", () => {
    setup();
    expect(screen.getByRole("heading", { name: "PNJ" })).toBeVisible();
    expect(
      screen.getByRole("searchbox", { name: "Rechercher des PNJ" }),
    ).toHaveAttribute("placeholder", "Nom…");
    expect(screen.getByText("7 PNJ")).toBeVisible();
  });

  it("reports what the GM types", () => {
    const { onSearchChange } = setup();
    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "gob" },
    });
    expect(onSearchChange).toHaveBeenCalledWith("gob");
  });

  it("marks the search so a shortcut can focus it", () => {
    setup();
    expect(screen.getByRole("searchbox")).toHaveAttribute(
      "data-search",
      "npcs",
    );
  });

  it("shows Effacer only while filtered, and clears on click", () => {
    const { unmount } = setup();
    expect(screen.queryByRole("button", { name: "Effacer" })).toBeNull();
    unmount();
    const { onClear } = setup({ filtered: true });
    fireEvent.click(screen.getByRole("button", { name: "Effacer" }));
    expect(onClear).toHaveBeenCalledOnce();
  });

  it("renders the controls slot between the search and Effacer", () => {
    setup({ controls: <button type="button">Control</button>, filtered: true });
    const all = screen.getAllByRole("button").map((b) => b.textContent);
    expect(all[0]).toBe("Control");
    expect(all[1]).toContain("Effacer");
  });

  it("says Clear in English", () => {
    const onClear = vi.fn<() => void>();
    render(
      <LanguageContext value="en">
        <FilterBar
          title="NPCs"
          search={{
            name: "npcs",
            label: "Search",
            placeholder: "",
            value: "x",
            onChange: vi.fn<(v: string) => void>(),
          }}
          filtered
          onClear={onClear}
          count="1 of 2 NPCs"
        />
      </LanguageContext>,
    );
    expect(screen.getByRole("button", { name: "Clear" })).toBeVisible();
  });
});
