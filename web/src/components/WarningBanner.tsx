import type { ValidationWarning } from "@dm-display/shared";
import { fr, translateError } from "../i18n/catalog.ts";

export type WarningBannerProps = { warnings: ValidationWarning[] };

export function WarningBanner({ warnings }: WarningBannerProps) {
  if (warnings.length === 0) return null;
  return (
    <section
      aria-label="Data warnings"
      className="border-b border-amber-500/30 bg-amber-950/50 px-6 py-3 text-sm text-amber-200"
    >
      <ul className="space-y-1">
        {warnings.map((w, i) => (
          // Two warnings may share path and code (e.g. one per bad entry).
          <li key={`${i}:${w.path}:${w.code}`}>
            <strong className="text-amber-100">{w.path}</strong>:{" "}
            {translateError(fr, w.code, w.params)}
          </li>
        ))}
      </ul>
    </section>
  );
}
