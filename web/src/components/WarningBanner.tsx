import type { ValidationWarning } from "@dm-display/shared";
import { translateError } from "../i18n/catalog.ts";
import { useCatalog } from "../i18n/useCatalog";

export type WarningBannerProps = { warnings: ValidationWarning[] };

export function WarningBanner({ warnings }: WarningBannerProps) {
  const { tx } = useCatalog();
  if (warnings.length === 0) return null;
  return (
    <section
      aria-label={tx.dataWarnings}
      className="border-b border-amber-500/30 bg-amber-950/50 px-6 py-3 text-sm text-amber-200"
    >
      <ul className="space-y-1">
        {warnings.map((w, i) => (
          // Two warnings may share path and code (e.g. one per bad entry).
          <li key={`${i}:${w.path}:${w.code}`}>
            <strong className="text-amber-100">{w.path}</strong>
            {": "}
            {translateError(tx, w.code, w.params)}
          </li>
        ))}
      </ul>
    </section>
  );
}
