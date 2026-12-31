import type { ReactNode } from "react";
import { useCatalog } from "../i18n/useCatalog";

/** The dashed frame an editor previews its draft in. */
export function PreviewFrame({
  className,
  children,
}: {
  /** The gap between the preview's rows, which the canvas sets per editor. */
  className: string;
  children: ReactNode;
}) {
  const { tx } = useCatalog();
  return (
    <section
      aria-label={tx.talentEditor.preview}
      className={`flex flex-col rounded-md border border-dashed border-divider px-3 py-2.5 ${className}`}
    >
      <div
        aria-hidden="true"
        className="text-[10px] tracking-[0.1em] text-accent-700 uppercase"
      >
        {tx.talentEditor.preview}
      </div>
      {children}
    </section>
  );
}
