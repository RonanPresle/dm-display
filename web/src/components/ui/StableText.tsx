import type { Catalog } from "../../i18n/catalog";
import { useCatalog } from "../../i18n/useCatalog";

/**
 * A label as wide as its longest translation: both share one grid cell, the
 * other Language invisible and out of the accessible name, so switching the
 * Language moves nothing.
 */
export function StableText({ text }: { text: (catalog: Catalog) => string }) {
  const { tx, txAlt } = useCatalog();
  return (
    <span className="inline-grid">
      <span className="col-start-1 row-start-1">{text(tx)}</span>
      <span aria-hidden="true" className="invisible col-start-1 row-start-1">
        {text(txAlt)}
      </span>
    </span>
  );
}
