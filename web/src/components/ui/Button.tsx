import type { LucideIcon } from "lucide-react";
import type { ComponentProps } from "react";
import { twMerge } from "tailwind-merge";

export type ButtonVariant =
  "primary" | "secondary" | "danger" | "ghost" | "icon";

const BASE =
  "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md border bg-transparent font-heading font-(--font-heading-weight) text-[14px] leading-[1.2] text-text disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const PAD = "px-[calc(var(--space-3)*1.2)] py-(--space-2)";
const SECONDARY = "border-divider hover:bg-text/7 active:bg-text/14";

const VARIANTS: Record<ButtonVariant, string> = {
  primary: `${PAD} border-accent text-accent hover:bg-accent/12 active:bg-accent/22`,
  secondary: `${PAD} ${SECONDARY}`,
  danger: `${PAD} border-danger bg-danger text-bg hover:bg-[color-mix(in_srgb,var(--color-danger)_85%,#000)]`,
  ghost:
    "border-transparent px-(--space-1) py-(--space-2) text-accent hover:bg-accent/10 active:bg-accent/18",
  icon: `size-9 p-0 ${SECONDARY}`,
};

type ButtonProps = ComponentProps<"button"> & {
  variant: ButtonVariant;
  /** Lucide icon drawn before the label; decorative, so name icon-only buttons with aria-label. */
  icon?: LucideIcon;
};

export function Button({
  variant,
  icon: Icon,
  type = "button",
  className,
  children,
  ...rest
}: ButtonProps) {
  // twMerge drops the earlier of two conflicting utilities, so a variant or
  // a caller's className wins over BASE whatever the stylesheet order.
  return (
    <button
      type={type}
      className={twMerge(BASE, VARIANTS[variant], className)}
      {...rest}
    >
      {Icon && <Icon aria-hidden="true" className="block" size={16} />}
      {children}
    </button>
  );
}
