import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SegmentedControl } from "./SegmentedControl";

type Kind = "all" | "rival" | "nemesis";
const options = [
  { value: "all", label: "All" },
  { value: "rival", label: "Rival" },
  { value: "nemesis", label: "Nemesis" },
] as const;

const view = (value: Kind, theme = "dark") => {
  const onChange = vi.fn<(v: Kind) => void>();
  render(
    <div data-theme={theme}>
      <SegmentedControl
        label="NPC type"
        value={value}
        options={options}
        onChange={onChange}
      />
    </div>,
  );
  return onChange;
};

describe("SegmentedControl", () => {
  it.each(["light", "dark"])(
    'renders a labelled radiogroup with the selected option in accent under data-theme="%s"',
    (theme) => {
      view("rival", theme);
      expect(
        screen.getByRole("radiogroup", { name: "NPC type" }),
      ).toBeInTheDocument();
      const rival = screen.getByRole("radio", { name: "Rival" });
      expect(rival).toBeChecked();
      expect(screen.getByRole("radio", { name: "All" })).not.toBeChecked();
      expect(rival.closest("label")).toHaveClass("text-accent");
      expect(screen.getByText("All").closest("label")).not.toHaveClass(
        "text-accent",
      );
    },
  );

  it("reports a clicked option", () => {
    const onChange = view("all");
    fireEvent.click(screen.getByRole("radio", { name: "Nemesis" }));
    expect(onChange).toHaveBeenCalledWith("nemesis");
  });

  it.each([
    ["ArrowRight", "rival", "nemesis"],
    ["ArrowDown", "rival", "nemesis"],
    ["ArrowLeft", "rival", "all"],
    ["ArrowUp", "rival", "all"],
    ["ArrowRight", "nemesis", "all"],
    ["ArrowLeft", "all", "nemesis"],
  ] as const)("%s from %s selects and focuses %s", (key, from, to) => {
    const onChange = view(from);
    fireEvent.keyDown(screen.getByRole("radio", { checked: true }), { key });
    expect(onChange).toHaveBeenCalledWith(to);
    const label = options.find((o) => o.value === to)?.label ?? "";
    expect(screen.getByRole("radio", { name: label })).toHaveFocus();
  });

  it("ignores other keys", () => {
    const onChange = view("all");
    fireEvent.keyDown(screen.getByRole("radio", { name: "All" }), {
      key: "a",
    });
    expect(onChange).not.toHaveBeenCalled();
  });
});
