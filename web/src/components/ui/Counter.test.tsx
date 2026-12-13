import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Counter, type CounterProps } from "./Counter";

const view = (props: Partial<CounterProps> = {}, theme = "dark") => {
  const onChange = vi.fn<(v: number) => void>();
  render(
    <div data-theme={theme}>
      <Counter label="Blessures" value={3} onChange={onChange} {...props} />
    </div>,
  );
  return onChange;
};
const dec = () => screen.getByRole("button", { name: "Blessures : diminuer" });
const inc = () => screen.getByRole("button", { name: "Blessures : augmenter" });

describe("Counter", () => {
  it.each(["light", "dark"])(
    'renders a labelled group with the value in tabular figures under data-theme="%s"',
    (theme) => {
      view({}, theme);
      const group = screen.getByRole("group", { name: "Blessures" });
      expect(group).toHaveTextContent("3");
      expect(screen.getByRole("status")).toHaveClass("tabular-nums");
    },
  );

  it("steps the value down and up, unbounded without min and max", () => {
    const onChange = view({ value: 0 });
    fireEvent.click(dec());
    fireEvent.click(inc());
    expect(onChange.mock.calls).toEqual([[-1], [1]]);
  });

  it("disables − at min and + at max", () => {
    const onChange = view({ value: 0, min: 0, max: 0 });
    expect(dec()).toBeDisabled();
    expect(inc()).toBeDisabled();
    fireEvent.click(dec());
    fireEvent.click(inc());
    expect(onChange).not.toHaveBeenCalled();
  });

  it("clamps a step into range", () => {
    const onChange = view({ value: 12, min: 0, max: 10 });
    fireEvent.click(dec());
    expect(onChange).toHaveBeenCalledWith(10);
  });
});
