import { ImageOff } from "lucide-react";

/** Stands in for an Illustration whose file cannot be loaded; the title is shown by the caller's caption. */
export function BrokenIllustration({ className }: { className: string }) {
  return (
    <div
      data-testid="illustration-broken"
      className={`grid place-items-center bg-surface text-text/40 ${className}`}
    >
      <ImageOff size={32} strokeWidth={1.5} aria-hidden="true" />
    </div>
  );
}
