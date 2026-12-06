import type { ValidationWarning } from "@dm-display/shared";

export type WarningBannerProps = { warnings: ValidationWarning[] };

export function WarningBanner({ warnings }: WarningBannerProps) {
  if (warnings.length === 0) return null;
  return (
    <section
      aria-label="Data warnings"
      className="border-b border-amber-500/30 bg-amber-950/50 px-6 py-3 text-sm text-amber-200"
    >
      <ul className="space-y-1">
        {warnings.map((w) => (
          <li key={`${w.world}/${w.filename}:${w.message}`}>
            <strong className="text-amber-100">
              {w.world ? `${w.world}/` : ""}
              {w.filename}
            </strong>
            : {w.message}
          </li>
        ))}
      </ul>
    </section>
  );
}
