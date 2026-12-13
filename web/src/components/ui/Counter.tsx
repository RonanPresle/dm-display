import { useCatalog } from "../../i18n/useCatalog";
import type { FieldLabelProps } from "./Field";

export type CounterProps = FieldLabelProps & {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
};

const buttonClass =
  "inline-flex size-8 cursor-pointer items-center justify-center rounded-md border border-divider text-text hover:bg-text/7 active:bg-text/14 disabled:cursor-not-allowed disabled:opacity-45";

/** A number with − and + buttons; `min` and `max` bound it when given. */
export function Counter({
  label,
  hideLabel = false,
  value,
  onChange,
  min = -Infinity,
  max = Infinity,
}: CounterProps) {
  const { tx } = useCatalog();
  return (
    <fieldset className="min-w-0">
      <legend
        className={hideLabel ? "sr-only" : "mb-[5px] text-xs text-text/70"}
      >
        {label}
      </legend>
      <div className="inline-flex items-center gap-(--space-2)">
        <button
          type="button"
          aria-label={tx.counter.decrease(label)}
          disabled={value <= min}
          onClick={() => onChange(Math.min(max, Math.max(min, value - 1)))}
          className={buttonClass}
        >
          {"−"}
        </button>
        <output
          aria-live="polite"
          className="min-w-[2ch] text-center text-sm tabular-nums"
        >
          {value}
        </output>
        <button
          type="button"
          aria-label={tx.counter.increase(label)}
          disabled={value >= max}
          onClick={() => onChange(Math.max(min, Math.min(max, value + 1)))}
          className={buttonClass}
        >
          {"+"}
        </button>
      </div>
    </fieldset>
  );
}
