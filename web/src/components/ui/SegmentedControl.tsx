import { useId, type KeyboardEvent } from "react";

export type SegmentedOption<T extends string> = { value: T; label: string };

export type SegmentedControlProps<T extends string> = {
  /** Accessible name of the radio group. */
  label: string;
  value: T;
  options: readonly SegmentedOption<T>[];
  onChange: (value: T) => void;
};

const STEP: Record<string, number> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
};

/** Canvas `.seg`/`.seg-opt`: one choice among options, native radios. */
export function SegmentedControl<T extends string>({
  label,
  value,
  options,
  onChange,
}: SegmentedControlProps<T>) {
  const name = useId();
  const current = options.findIndex((o) => o.value === value);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = STEP[e.key];
    if (step === undefined) return;
    const n = options.length;
    const next = (Math.max(current, 0) + step + n) % n;
    const option = options[next];
    if (!option) return;
    e.preventDefault();
    onChange(option.value);
    e.currentTarget.querySelectorAll<HTMLInputElement>("input")[next]?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-label={label}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      className="inline-flex overflow-hidden rounded-md border border-divider"
    >
      {options.map((o, i) => {
        const on = i === current;
        return (
          <label
            key={o.value}
            className={`inline-flex cursor-pointer items-center gap-1.5 px-3 py-[7px] text-[13px] has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-accent ${i > 0 ? "border-l border-divider" : ""} ${on ? "text-accent shadow-[inset_0_0_0_1px_var(--color-accent)]" : "hover:bg-text/7"}`}
          >
            <input
              type="radio"
              className="sr-only"
              name={name}
              value={o.value}
              checked={on}
              onChange={() => onChange(o.value)}
            />
            {o.label}
          </label>
        );
      })}
    </div>
  );
}
