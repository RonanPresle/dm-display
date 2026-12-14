import type { Catalog } from "../../i18n/catalog";
import { useCatalog } from "../../i18n/useCatalog";

type Text = (catalog: Catalog) => string;

/**
 * A label as wide as its longest translation: both share one grid cell, the
 * other Language invisible and out of the accessible name, so switching the
 * Language moves nothing. `reserve` lists the other labels the same control
 * can show (Play and Pause), so switching between them moves nothing either.
 */
export function StableText({
  text,
  reserve = [],
}: {
  text: Text;
  reserve?: readonly Text[];
}) {
  const { tx, txAlt } = useCatalog();
  const hidden = [text(txAlt), ...reserve.flatMap((t) => [t(tx), t(txAlt)])];
  return (
    <span className="inline-grid">
      <span className="col-start-1 row-start-1">{text(tx)}</span>
      {hidden.map((label, i) => (
        <span
          key={i}
          aria-hidden="true"
          className="invisible col-start-1 row-start-1"
        >
          {label}
        </span>
      ))}
    </span>
  );
}
