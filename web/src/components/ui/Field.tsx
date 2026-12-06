import type { ReactNode } from "react";

/** Canvas `.input`: divider border, hover darkens it, accent border on focus. */
export const fieldClass =
  "min-h-9 w-full rounded-md border border-divider bg-transparent px-2.5 py-1.5 text-sm text-text caret-accent hover:border-text/45 focus-visible:border-accent focus-visible:outline-offset-0";

export type FieldLabelProps = {
  /** Accessible name, shown above the control unless `hideLabel`. */
  label: string;
  hideLabel?: boolean; // label for assistive tech only (filter rows)
};

export function Field({
  id,
  label,
  hideLabel = false,
  children,
}: FieldLabelProps & { id: string; children: ReactNode }) {
  return (
    <div>
      <label
        htmlFor={id}
        className={
          hideLabel ? "sr-only" : "mb-[5px] block text-xs text-text/70"
        }
      >
        {label}
      </label>
      {children}
    </div>
  );
}
