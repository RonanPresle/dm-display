import type { ReactNode } from "react";

export type TagVariant = "neutral" | "outline" | "accent";

const VARIANTS: Record<TagVariant, string> = {
  neutral: "bg-neutral-100 text-neutral-800",
  outline: "border border-accent text-accent",
  accent: "bg-accent-100 text-accent-800",
};

type TagProps = {
  variant: TagVariant;
  /** Smaller, for tags inside a popover. */
  compact?: boolean;
  children: ReactNode;
};

export function Tag({ variant, compact = false, children }: TagProps) {
  return (
    <span
      data-testid="tag"
      className={`inline-flex items-center rounded-[calc(var(--radius-md)*0.75)] ${compact ? "px-[7px] py-px text-[10.5px]" : "px-2.5 py-0.75 text-[11px]"} tracking-[0.02em] ${VARIANTS[variant]}`}
    >
      {children}
    </span>
  );
}
