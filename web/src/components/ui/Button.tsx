import type { LucideIcon } from "lucide-react";
import type { ComponentProps } from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "icon";

const BASE =
  "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md border bg-transparent font-heading font-(--font-heading-weight) text-[14px] leading-[1.2] text-text disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const PAD = "px-[calc(var(--space-3)*1.2)] py-(--space-2)";
const SECONDARY = "border-divider hover:bg-text/7 active:bg-text/14";

/* Each variant sets its own border colour: a transparent one in BASE would
   come later in the stylesheet and win over border-accent / border-divider. */
const VARIANTS: Record<ButtonVariant, string> = {
  primary: `${PAD} border-accent text-accent hover:bg-accent/12 active:bg-accent/22`,
  secondary: `${PAD} ${SECONDARY}`,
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
  const classes = [BASE, VARIANTS[variant], className]
    .filter(Boolean)
    .join(" ");
  return (
    <button type={type} className={classes} {...rest}>
      {Icon && <Icon aria-hidden="true" className="block" size={16} />}
      {children}
    </button>
  );
}
