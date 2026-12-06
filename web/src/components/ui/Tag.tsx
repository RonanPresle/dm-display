import type { ReactNode } from "react";

export type TagVariant = "neutral" | "outline" | "accent";

const VARIANTS: Record<TagVariant, string> = {
  neutral: "bg-neutral-100 text-neutral-800",
  outline: "border border-accent text-accent",
  accent: "bg-accent-100 text-accent-800",
};

type TagProps = { variant: TagVariant; children: ReactNode };

export function Tag({ variant, children }: TagProps) {
  return (
    <span
      className={`inline-flex items-center rounded-[calc(var(--radius-md)*0.75)] px-2.5 py-0.75 text-[11px] tracking-[0.02em] ${VARIANTS[variant]}`}
    >
      {children}
    </span>
  );
}
